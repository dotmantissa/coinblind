import "server-only";

import { mapWithConcurrency } from "@/lib/server/async";
import { getTokenExitData } from "@/lib/server/token";
import { getWalletPortfolio } from "@/lib/server/wallet";
import { aggregateConfidence, scoreToken } from "@/lib/scoring/exit-exposure";
import type {
  Holding,
  PortfolioResponse,
  ScoredHolding,
  TokenScore,
  UnscoredHolding,
} from "@/lib/types/product";

const SCORED_HOLDINGS_LIMIT = 8;
const TOKEN_CONCURRENCY = 3;

function scoreable(holding: Holding) {
  return (
    !holding.isNative &&
    !holding.isStablecoin &&
    !holding.isWrappedNative &&
    holding.valueUsd !== null &&
    holding.valueUsd > 0
  );
}

export async function buildPortfolioExposure(address: string): Promise<PortfolioResponse> {
  const portfolio = await getWalletPortfolio(address);
  const scoreableHoldings = portfolio.holdings
    .filter(scoreable)
    .sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0));
  const selected = scoreableHoldings.slice(0, SCORED_HOLDINGS_LIMIT);

  const scored = await mapWithConcurrency(selected, TOKEN_CONCURRENCY, async (holding) => {
    const walletPnl = portfolio.pnlByToken.get(holding.address.toLowerCase()) ?? null;
    try {
      const data = await getTokenExitData(holding.address, {
        tokenInfo: {
          address: holding.address,
          name: holding.name,
          symbol: holding.symbol,
          imageUrl: holding.imageUrl,
        },
      });
      const score = scoreToken({
        holdingValueUsd: holding.valueUsd,
        poolLiquidityUsd: data.poolLiquidityUsd,
        poolCount: data.pools.length,
        traders: data.traders,
        liquidityEvents: data.liquidityEvents,
        holders: null,
        priceHistory: null,
        walletPnl,
      });
      return {
        ...holding,
        score,
        walletPnl,
        evidence: data.evidence,
        warnings: data.warnings,
      } satisfies ScoredHolding;
    } catch {
      const score = scoreToken({
        holdingValueUsd: holding.valueUsd,
        poolLiquidityUsd: null,
        poolCount: 0,
        traders: null,
        liquidityEvents: null,
        holders: null,
        priceHistory: null,
        walletPnl,
      });
      return {
        ...holding,
        score,
        walletPnl,
        evidence: [],
        warnings: ["Token data could not be loaded."],
      } satisfies ScoredHolding;
    }
  });

  const scoredWithValue = scored.filter((holding) => holding.valueUsd !== null && holding.score.score !== null);
  const weightedValue = scoredWithValue.reduce((sum, holding) => sum + (holding.valueUsd ?? 0), 0);
  const weightedScore = scoredWithValue.reduce(
    (sum, holding) => sum + (holding.score.score ?? 0) * (holding.valueUsd ?? 0),
    0,
  );
  const exitExposure = weightedValue > 0 ? Math.round((weightedScore / weightedValue) * 10) / 10 : null;
  const scores: TokenScore[] = scored.map((holding) => holding.score);
  const confidence = aggregateConfidence(scores);
  const scoredValueUsd = scoredWithValue.reduce((sum, holding) => sum + (holding.valueUsd ?? 0), 0);

  const unscored: UnscoredHolding[] = [];
  for (const holding of portfolio.holdings) {
    if (holding.isNative) {
      unscored.push({ ...holding, reason: "Native asset — not scored for exit exposure." });
    } else if (holding.isWrappedNative) {
      unscored.push({ ...holding, reason: "Wrapped native asset — top-trader data is unsupported." });
    } else if (holding.isStablecoin) {
      unscored.push({ ...holding, reason: "Stablecoin — excluded from exit-exposure scoring." });
    } else if (!scoreable(holding)) {
      unscored.push({ ...holding, reason: "No usable USD holding value." });
    } else if (!scoreableHoldings.slice(0, SCORED_HOLDINGS_LIMIT).some((item) => item.address === holding.address)) {
      unscored.push({ ...holding, reason: `Outside the top ${SCORED_HOLDINGS_LIMIT} holdings by value.` });
    }
  }

  const warnings = [...portfolio.warnings];
  if (scored.some((holding) => holding.score.verdict === "insufficient")) {
    warnings.push("Some holdings have insufficient data for a confident exit verdict.");
  }

  return {
    wallet: address,
    totalValueUsd: portfolio.totalValueUsd,
    scoreableValueUsd: portfolio.scoreableValueUsd,
    scoredValueUsd,
    exitExposure,
    confidence,
    holdings: scored,
    unscored,
    totalHoldings: portfolio.holdings.length,
    highRiskCount: scored.filter((holding) => holding.score.verdict === "high").length,
    pnlStatus: portfolio.pnlStatus,
    warnings,
    evidence: portfolio.evidence,
    fetchedAt: new Date().toISOString(),
  };
}
