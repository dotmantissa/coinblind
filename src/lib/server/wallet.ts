import "server-only";

import { cgGet, CoinGeckoError } from "@/lib/server/coingecko";
import { normalizeHolding, normalizeWalletPnl } from "@/lib/server/normalize";
import type { CgWalletBalancesResponse, CgWalletPnlResponse } from "@/lib/types/coingecko";
import type { EvidenceMeta, Holding, PnlStatus, WalletPnlStat, WalletPortfolio } from "@/lib/types/product";

interface WalletPortfolioResult extends WalletPortfolio {
  warnings: string[];
}

export async function getWalletPortfolio(address: string): Promise<WalletPortfolioResult> {
  const warnings: string[] = [];
  const evidence: EvidenceMeta[] = [];
  const [balancesResult, pnlResult] = await Promise.allSettled([
    cgGet<CgWalletBalancesResponse>(
      `/onchain/wallets/${encodeURIComponent(address)}/balances?networks=solana&per_page=100`,
      { ttlMs: 60_000, revalidate: 60 },
    ),
    cgGet<CgWalletPnlResponse>(
      `/onchain/wallets/${encodeURIComponent(address)}/pnl?networks=solana&per_page=300`,
      { ttlMs: 300_000 },
    ),
  ]);

  if (balancesResult.status === "rejected") {
    throw balancesResult.reason;
  }

  evidence.push(balancesResult.value.evidence);
  const balances = balancesResult.value.data.data.attributes.balances ?? [];
  const holdings: Holding[] = balances.map(normalizeHolding);
  const totalValueUsd = holdings.reduce((sum, holding) => sum + (holding.valueUsd ?? 0), 0);
  const scoreableValueUsd = holdings
    .filter((holding) => !holding.isNative && !holding.isStablecoin && !holding.isWrappedNative)
    .reduce((sum, holding) => sum + (holding.valueUsd ?? 0), 0);

  let pnlByToken = new Map<string, WalletPnlStat>();
  let pnlStatus: PnlStatus = "not_requested";

  if (pnlResult.status === "fulfilled") {
    pnlByToken = normalizeWalletPnl(pnlResult.value.data);
    evidence.push(pnlResult.value.evidence);
    if (pnlByToken.size > 0) {
      pnlStatus = "available";
    } else {
      pnlStatus = "empty";
      warnings.push("Wallet PnL returned no token-level cost basis for this address.");
    }
  } else {
    pnlStatus = pnlResult.reason instanceof CoinGeckoError ? "unsupported" : "error";
    warnings.push("Wallet PnL is unavailable for this address; exit scoring continues without cost-basis data.");
  }

  return {
    wallet: address,
    totalValueUsd,
    scoreableValueUsd,
    holdings,
    pnlByToken,
    pnlStatus,
    evidence,
    warnings,
    fetchedAt: new Date().toISOString(),
  };
}
