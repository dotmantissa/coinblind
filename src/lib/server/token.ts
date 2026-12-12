import "server-only";

import { cgGet, CoinGeckoError } from "@/lib/server/coingecko";
import {
  normalizeHolderHistory,
  normalizeLiquidityEvents,
  normalizeOhlcv,
  normalizePools,
  normalizeTraders,
  normalizeTrades,
} from "@/lib/server/normalize";
import type {
  CgHoldersChartResponse,
  CgLiquidityEventsResponse,
  CgOhlcvResponse,
  CgTokenInfoResponse,
  CgTokenPoolsResponse,
  CgTopTradersResponse,
  CgTradesResponse,
} from "@/lib/types/coingecko";
import type {
  EvidenceMeta,
  HolderPoint,
  LiquidityEvent,
  OhlcvPoint,
  PoolSummary,
  TokenExitData,
  TokenInfo,
  TradeMarker,
  Trader,
} from "@/lib/types/product";

export interface TokenInfoInput {
  address: string;
  name: string;
  symbol: string;
  imageUrl?: string | null;
}

export interface TokenExitOptions {
  includeAutopsy?: boolean;
  tokenInfo?: TokenInfoInput | null;
}

export async function getTokenExitData(
  tokenAddress: string,
  options: TokenExitOptions = {},
): Promise<TokenExitData> {
  const warnings: string[] = [];
  const evidence: EvidenceMeta[] = [];
  const encoded = encodeURIComponent(tokenAddress);
  const infoPromise = options.tokenInfo
    ? Promise.resolve(null)
    : cgGet<CgTokenInfoResponse>(`/onchain/networks/solana/tokens/${encoded}/info`, {
        ttlMs: 900_000,
      });

  const [tradersResult, poolsResult, infoResult] = await Promise.allSettled([
    cgGet<CgTopTradersResponse>(
      `/onchain/networks/solana/tokens/${encoded}/top_traders?traders=max&sort=realized_pnl_usd_desc`,
      { ttlMs: 300_000 },
    ),
    cgGet<CgTokenPoolsResponse>(
      `/onchain/networks/solana/tokens/${encoded}/pools?page=1&include=dex`,
      { ttlMs: 300_000 },
    ),
    infoPromise,
  ]);

  let traders: Trader[] | null = null;
  if (tradersResult.status === "fulfilled" && tradersResult.value) {
    traders = normalizeTraders(tradersResult.value.data);
    evidence.push(tradersResult.value.evidence);
  } else {
    warnings.push("Top trader data is unavailable for this token.");
    if (tradersResult.status === "rejected" && !(tradersResult.reason instanceof CoinGeckoError)) {
      warnings.push("The top trader request failed unexpectedly.");
    }
  }

  let pools: PoolSummary[] = [];
  if (poolsResult.status === "fulfilled" && poolsResult.value) {
    pools = normalizePools(poolsResult.value.data);
    evidence.push(poolsResult.value.evidence);
  } else {
    warnings.push("Pool depth is unavailable for this token.");
  }

  let tokenInfo: TokenInfo;
  if (options.tokenInfo) {
    tokenInfo = {
      address: options.tokenInfo.address,
      name: options.tokenInfo.name,
      symbol: options.tokenInfo.symbol,
      imageUrl: options.tokenInfo.imageUrl ?? null,
    };
  } else if (infoResult.status === "fulfilled" && infoResult.value) {
    const attributes = infoResult.value.data.data.attributes;
    tokenInfo = {
      address: attributes.address,
      name: attributes.name,
      symbol: attributes.symbol,
      imageUrl: attributes.image_url,
    };
    evidence.push(infoResult.value.evidence);
  } else {
    tokenInfo = {
      address: tokenAddress,
      name: "Unknown token",
      symbol: "TOKEN",
      imageUrl: null,
    };
    warnings.push("Token metadata is unavailable.");
  }

  const poolLiquidityUsd =
    pools.length > 0
      ? pools
          .slice(0, 5)
          .reduce((sum, pool) => sum + (pool.reserveUsd ?? 0), 0) || null
      : null;

  const supportedPools = pools.filter((pool) => pool.supportsLiquidityEvents).slice(0, 2);
  let liquidityEvents: LiquidityEvent[] | null = null;
  if (supportedPools.length > 0) {
    const eventResults = await Promise.allSettled(
      supportedPools.map((pool) =>
        cgGet<CgLiquidityEventsResponse>(
          `/onchain/networks/solana/pools/${encodeURIComponent(pool.address)}/liquidity_events?per_page=50`,
          { ttlMs: 300_000 },
        ),
      ),
    );
    const collected: LiquidityEvent[] = [];
    for (let index = 0; index < eventResults.length; index += 1) {
      const result = eventResults[index];
      const pool = supportedPools[index];
      if (result.status === "fulfilled") {
        collected.push(...normalizeLiquidityEvents(result.value.data, pool.address));
        evidence.push(result.value.evidence);
      } else {
        warnings.push(`Liquidity events are unavailable for pool ${pool.address}.`);
      }
    }
    liquidityEvents = collected.sort((a, b) => b.timestamp - a.timestamp);
  } else {
    warnings.push("No PumpSwap or Meteora DAMM v2 pool is available for liquidity-event history.");
  }

  let holders: HolderPoint[] | null = null;
  let priceHistory: OhlcvPoint[] | null = null;
  let trades: TradeMarker[] | null = null;

  if (options.includeAutopsy) {
    const [holdersResult, ohlcvResult, tradesResult] = await Promise.allSettled([
      cgGet<CgHoldersChartResponse>(
        `/onchain/networks/solana/tokens/${encoded}/holders_chart?days=30`,
        { ttlMs: 900_000 },
      ),
      cgGet<CgOhlcvResponse>(
        `/onchain/networks/solana/tokens/${encoded}/ohlcv/day?limit=30`,
        { ttlMs: 300_000 },
      ),
      cgGet<CgTradesResponse>(
        `/onchain/networks/solana/tokens/${encoded}/trades?trading_period=30d&trade_volume_in_usd_greater_than=1000&per_page=300`,
        { ttlMs: 60_000, revalidate: 60 },
      ),
    ]);

    if (holdersResult.status === "fulfilled") {
      holders = normalizeHolderHistory(holdersResult.value.data);
      evidence.push(holdersResult.value.evidence);
    } else {
      warnings.push("Holder history is unavailable for this token.");
    }

    if (ohlcvResult.status === "fulfilled") {
      priceHistory = normalizeOhlcv(ohlcvResult.value.data);
      evidence.push(ohlcvResult.value.evidence);
    } else {
      warnings.push("Price history is unavailable for this token.");
    }

    if (tradesResult.status === "fulfilled") {
      trades = normalizeTrades(tradesResult.value.data);
      evidence.push(tradesResult.value.evidence);
    } else {
      warnings.push("Recent trades are unavailable for this token.");
    }
  }

  return {
    token: tokenInfo,
    traders,
    pools,
    poolLiquidityUsd,
    liquidityEvents,
    holders,
    priceHistory,
    trades,
    evidence,
    warnings,
    fetchedAt: new Date().toISOString(),
  };
}
