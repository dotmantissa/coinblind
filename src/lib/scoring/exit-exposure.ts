import { clamp } from "@/lib/format";
import type {
  Confidence,
  HolderPoint,
  LiquidityEvent,
  OhlcvPoint,
  ScoreCoverage,
  Signal,
  TokenScore,
  Trader,
  Verdict,
  WalletPnlStat,
} from "@/lib/types/product";

export const SIGNAL_WEIGHTS = {
  bagShare: 35,
  winnerSellThrough: 30,
  liquidityDrain: 20,
  profitConcentration: 10,
  holderDivergence: 5,
} as const;

export interface ScoreTokenInput {
  holdingValueUsd: number | null;
  poolLiquidityUsd: number | null;
  poolCount: number;
  traders: Trader[] | null;
  liquidityEvents: LiquidityEvent[] | null;
  holders: HolderPoint[] | null;
  priceHistory: OhlcvPoint[] | null;
  walletPnl?: WalletPnlStat | null;
}

function unavailable(id: string, label: string, weight: number, detail: string): Signal {
  return {
    id,
    label,
    formattedValue: "Unavailable",
    risk: 0,
    weight,
    available: false,
    detail,
  };
}

function bagShareSignal(holdingValueUsd: number | null, poolLiquidityUsd: number | null): Signal {
  if (holdingValueUsd === null || holdingValueUsd <= 0 || poolLiquidityUsd === null || poolLiquidityUsd <= 0) {
    return unavailable(
      "bag-share",
      "Bag share",
      SIGNAL_WEIGHTS.bagShare,
      "Pool depth or holding value is unavailable.",
    );
  }

  const bagShare = holdingValueUsd / poolLiquidityUsd;
  let risk = 100;
  if (bagShare <= 0.005) risk = 0;
  else if (bagShare <= 0.02) risk = 25;
  else if (bagShare <= 0.05) risk = 50;
  else if (bagShare <= 0.1) risk = 75;

  return {
    id: "bag-share",
    label: "Bag share",
    formattedValue: `${(bagShare * 100).toFixed(2)}% of visible depth`,
    risk,
    weight: SIGNAL_WEIGHTS.bagShare,
    available: true,
    detail: `Your ${holdingValueUsd.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    })} position is ${(bagShare * 100).toFixed(2)}% of the visible top-pool liquidity.`,
    endpoint: "/onchain/networks/solana/tokens/{address}/pools",
  };
}

function winnerSellThroughSignal(traders: Trader[] | null): Signal {
  const profitable = (traders ?? []).filter(
    (trader) => trader.realizedPnlUsd > 0 && trader.boughtTokenAmount > 0,
  );

  if (profitable.length < 3) {
    return unavailable(
      "winner-sell-through",
      "Winner sell-through",
      SIGNAL_WEIGHTS.winnerSellThrough,
      "Fewer than three profitable wallets have usable buy and sell amounts.",
    );
  }

  const totalWeight = profitable.reduce((sum, trader) => sum + trader.realizedPnlUsd, 0);
  const weightedRatio =
    totalWeight > 0
      ? profitable.reduce(
          (sum, trader) =>
            sum +
            Math.min(1, trader.soldTokenAmount / trader.boughtTokenAmount) * trader.realizedPnlUsd,
          0,
        ) / totalWeight
      : 0;
  const risk = Math.round(weightedRatio * 100);

  return {
    id: "winner-sell-through",
    label: "Winner sell-through",
    formattedValue: `${risk}% of bought tokens sold`,
    risk,
    weight: SIGNAL_WEIGHTS.winnerSellThrough,
    available: true,
    detail: `Weighted across ${profitable.length} profitable wallets by realized PnL. Ratios above 100% are capped.`,
    endpoint: "/onchain/networks/solana/tokens/{address}/top_traders",
  };
}

function profitConcentrationSignal(traders: Trader[] | null): Signal {
  const profitable = (traders ?? [])
    .filter((trader) => trader.realizedPnlUsd > 0)
    .sort((a, b) => b.realizedPnlUsd - a.realizedPnlUsd);

  if (profitable.length < 3) {
    return unavailable(
      "profit-concentration",
      "Profit concentration",
      SIGNAL_WEIGHTS.profitConcentration,
      "Not enough profitable wallets to compare profit concentration.",
    );
  }

  const totalProfit = profitable.reduce((sum, trader) => sum + trader.realizedPnlUsd, 0);
  const topThree = profitable.slice(0, 3).reduce((sum, trader) => sum + trader.realizedPnlUsd, 0);
  const concentration = totalProfit > 0 ? topThree / totalProfit : 0;
  const risk = clamp(((concentration - 0.35) / 0.65) * 100, 0, 100);

  return {
    id: "profit-concentration",
    label: "Profit concentration",
    formattedValue: `${(concentration * 100).toFixed(0)}% in top 3`,
    risk: Math.round(risk),
    weight: SIGNAL_WEIGHTS.profitConcentration,
    available: true,
    detail: "The share of positive realized PnL held by the top three profitable wallets.",
    endpoint: "/onchain/networks/solana/tokens/{address}/top_traders",
  };
}

function liquidityDrainSignal(events: LiquidityEvent[] | null): Signal {
  if (!events || events.length === 0) {
    return unavailable(
      "liquidity-drain",
      "Liquidity drain",
      SIGNAL_WEIGHTS.liquidityDrain,
      "No supported PumpSwap or Meteora DAMM v2 liquidity events were returned.",
    );
  }

  const added = events
    .filter((event) => event.kind === "add")
    .reduce((sum, event) => sum + event.volumeUsd, 0);
  const removed = events
    .filter((event) => event.kind === "remove")
    .reduce((sum, event) => sum + event.volumeUsd, 0);
  const total = added + removed;

  if (total <= 0) {
    return unavailable(
      "liquidity-drain",
      "Liquidity drain",
      SIGNAL_WEIGHTS.liquidityDrain,
      "Liquidity events exist but none contain a usable USD volume.",
    );
  }

  const drain = removed / total;
  const risk = Math.round(drain * 100);

  return {
    id: "liquidity-drain",
    label: "Liquidity drain",
    formattedValue: `${risk}% of tracked flow was removals`,
    risk,
    weight: SIGNAL_WEIGHTS.liquidityDrain,
    available: true,
    detail: `Across ${events.length} tracked events, ${removed.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    })} was removed and ${added.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    })} was added.`,
    endpoint: "/onchain/networks/solana/pools/{pool}/liquidity_events",
  };
}

function holderDivergenceSignal(
  holders: HolderPoint[] | null,
  priceHistory: OhlcvPoint[] | null,
): Signal {
  if (!holders || holders.length < 2 || !priceHistory || priceHistory.length < 2) {
    return unavailable(
      "holder-divergence",
      "Holder divergence",
      SIGNAL_WEIGHTS.holderDivergence,
      "Holder history or price history is unavailable for this token.",
    );
  }

  const firstHolders = holders[0];
  const latestHolders = holders[holders.length - 1];
  const firstPrice = priceHistory[0];
  const latestPrice = priceHistory[priceHistory.length - 1];
  const holderChange = firstHolders.count > 0 ? ((latestHolders.count - firstHolders.count) / firstHolders.count) * 100 : 0;
  const priceChange = firstPrice.close > 0 ? ((latestPrice.close - firstPrice.close) / firstPrice.close) * 100 : 0;
  const risk = clamp(Math.max(0, -holderChange) * 2.5 + Math.max(0, -priceChange) * 1, 0, 100);

  return {
    id: "holder-divergence",
    label: "Holder divergence",
    formattedValue: `${holderChange >= 0 ? "+" : ""}${holderChange.toFixed(1)}% holders / ${priceChange >= 0 ? "+" : ""}${priceChange.toFixed(1)}% price`,
    risk: Math.round(risk),
    weight: SIGNAL_WEIGHTS.holderDivergence,
    available: true,
    detail: `Holder count moved from ${firstHolders.count.toLocaleString()} to ${latestHolders.count.toLocaleString()} over the observed window.`,
    endpoint: "/onchain/networks/solana/tokens/{address}/holders_chart",
  };
}

function confidenceFor(input: ScoreTokenInput, signals: Signal[]): Confidence {
  const profitable = (input.traders ?? []).filter((trader) => trader.realizedPnlUsd > 0);
  const usable = profitable.filter(
    (trader) => trader.boughtTokenAmount > 0 && trader.soldTokenAmount >= 0,
  );
  const usableRatio = profitable.length > 0 ? usable.length / profitable.length : 0;
  const available = signals.filter((signal) => signal.available);
  const hasBagShare = available.some((signal) => signal.id === "bag-share");
  const hasLiquidityHistory = available.some((signal) => signal.id === "liquidity-drain");
  const hasHolderHistory = available.some((signal) => signal.id === "holder-divergence");

  if (profitable.length < 8 || !hasBagShare || available.length < 2) return "low";
  if (profitable.length >= 20 && usableRatio >= 0.7 && hasLiquidityHistory && hasHolderHistory) {
    return "high";
  }
  return "medium";
}

function verdictFor(score: number | null, confidence: Confidence): Verdict {
  if (score === null || confidence === "low") return "insufficient";
  if (score >= 65) return "high";
  if (score >= 40) return "mixed";
  return "low";
}

function summaryFor(signals: Signal[]): string {
  const available = signals.filter((signal) => signal.available).sort((a, b) => b.risk * b.weight - a.risk * a.weight);
  if (available.length === 0) return "Not enough usable data to produce a confident exit verdict.";

  const primary = available[0];
  if (primary.id === "bag-share") {
    return `Your position is ${primary.formattedValue.replace(" of visible depth", "")} of visible pool depth.`;
  }
  if (primary.id === "winner-sell-through") {
    return `Top profitable wallets have sold ${primary.formattedValue.replace("% of bought tokens sold", "%")} of the tokens they bought.`;
  }
  if (primary.id === "liquidity-drain") {
    return `Liquidity removals made up ${primary.formattedValue.replace("% of tracked flow was removals", "%")} of tracked flow.`;
  }
  if (primary.id === "profit-concentration") {
    return `The top profitable wallets account for ${primary.formattedValue.replace("% in top 3", "%")} of visible realized gains.`;
  }
  return `Holder count moved ${primary.formattedValue.split(" / ")[0]} over the observed window.`;
}

export function scoreToken(input: ScoreTokenInput): TokenScore {
  const signals = [
    bagShareSignal(input.holdingValueUsd, input.poolLiquidityUsd),
    winnerSellThroughSignal(input.traders),
    liquidityDrainSignal(input.liquidityEvents),
    profitConcentrationSignal(input.traders),
    holderDivergenceSignal(input.holders, input.priceHistory),
  ];
  const available = signals.filter((signal) => signal.available);
  const availableWeight = available.reduce((sum, signal) => sum + signal.weight, 0);
  const confidence = confidenceFor(input, signals);
  const score =
    availableWeight > 0
      ? Math.round(available.reduce((sum, signal) => sum + signal.risk * signal.weight, 0) / availableWeight)
      : null;
  const verdict = verdictFor(score, confidence);
  const profitableTraders = (input.traders ?? []).filter((trader) => trader.realizedPnlUsd > 0).length;
  const usableTraders = (input.traders ?? []).filter(
    (trader) => trader.realizedPnlUsd > 0 && trader.boughtTokenAmount > 0,
  ).length;
  const coverage: ScoreCoverage = {
    profitableTraders,
    usableTraders,
    poolCount: input.poolCount,
    hasBagShare: signals.some((signal) => signal.id === "bag-share" && signal.available),
    hasLiquidityHistory: signals.some((signal) => signal.id === "liquidity-drain" && signal.available),
    hasHolderHistory: signals.some((signal) => signal.id === "holder-divergence" && signal.available),
    hasPnl: input.walletPnl !== null && input.walletPnl !== undefined,
  };

  return {
    score,
    verdict,
    confidence,
    signals,
    notAssessed: signals.filter((signal) => !signal.available).map((signal) => `${signal.label}: ${signal.detail}`),
    summary: verdict === "insufficient" ? "Not enough usable data to produce a confident exit verdict." : summaryFor(signals),
    coverage,
  };
}

export function aggregateConfidence(scores: TokenScore[]): Confidence {
  if (scores.length === 0) return "low";
  const high = scores.filter((score) => score.confidence === "high").length;
  const medium = scores.filter((score) => score.confidence === "medium").length;
  if (high >= Math.ceil(scores.length / 2)) return "high";
  if (medium + high >= Math.ceil(scores.length / 2)) return "medium";
  return "low";
}
