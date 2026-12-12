import type {
  CgBalance,
  CgHoldersChartResponse,
  CgLiquidityEvent,
  CgLiquidityEventsResponse,
  CgOhlcvResponse,
  CgPool,
  CgTokenPoolsResponse,
  CgTopTradersResponse,
  CgTrade,
  CgTrader,
  CgTradesResponse,
  CgWalletPnlResponse,
  CgWalletTokenStat,
} from "@/lib/types/coingecko";
import type {
  HolderPoint,
  Holding,
  LiquidityEvent,
  OhlcvPoint,
  PoolSummary,
  TradeMarker,
  Trader,
  WalletPnlStat,
} from "@/lib/types/product";
import { toNumber } from "@/lib/format";

const STABLE_SYMBOLS = new Set([
  "USDC",
  "USDT",
  "USDE",
  "USDS",
  "DAI",
  "FDUSD",
  "PYUSD",
  "USDG",
  "EURC",
  "EURT",
]);

const STABLE_IDS = new Set([
  "usd-coin",
  "tether",
  "ethena-usde",
  "usds",
  "dai",
  "first-digital-usd",
  "paypal-usd",
  "global-dollar",
  "euro-coin",
]);

const WRAPPED_SOL = "So11111111111111111111111111111111111111112";
const NATIVE_SOL = "11111111111111111111111111111111";

export function normalizeHolding(balance: CgBalance): Holding {
  const decimals = balance.decimals ?? 0;
  const rawBalance = toNumber(balance.balance_raw);
  const fallbackBalance = rawBalance !== null && decimals >= 0 ? rawBalance / 10 ** decimals : null;
  const isNative = balance.token_type === "native" || balance.address === NATIVE_SOL;
  const isWrappedNative = balance.address === WRAPPED_SOL;
  const isStablecoin =
    STABLE_SYMBOLS.has(balance.symbol?.toUpperCase()) ||
    Boolean(balance.coingecko_coin_id && STABLE_IDS.has(balance.coingecko_coin_id));

  return {
    address: balance.address,
    symbol: balance.symbol || "TOKEN",
    name: balance.name || balance.symbol || "Unknown token",
    imageUrl: null,
    valueUsd: toNumber(balance.value_usd),
    balance: toNumber(balance.balance) ?? fallbackBalance,
    priceUsd: toNumber(balance.price_usd),
    change24h: toNumber(balance.h24_price_change_percentage),
    reserveUsd: toNumber(balance.total_reserve_in_usd),
    isNative,
    isStablecoin,
    isWrappedNative,
  };
}

export function normalizeWalletPnl(response: CgWalletPnlResponse): Map<string, WalletPnlStat> {
  const map = new Map<string, WalletPnlStat>();
  for (const stat of response.data.attributes.token_stats ?? []) {
    const normalized = normalizeWalletPnlStat(stat);
    map.set(normalized.address.toLowerCase(), normalized);
  }
  return map;
}

export function normalizeWalletPnlStat(stat: CgWalletTokenStat): WalletPnlStat {
  return {
    address: stat.address,
    name: stat.name,
    symbol: stat.symbol,
    realizedPnlUsd: toNumber(stat.realized_pnl_usd),
    unrealizedPnlUsd: toNumber(stat.unrealized_pnl_usd),
    averageBuyPriceUsd: toNumber(stat.average_buy_price_usd),
    averageSellPriceUsd: toNumber(stat.average_sell_price_usd),
    totalBuyCount: stat.total_buy_count ?? 0,
    totalSellCount: stat.total_sell_count ?? 0,
    totalBuyTokenAmount: toNumber(stat.total_buy_token_amount),
    totalSellTokenAmount: toNumber(stat.total_sell_token_amount),
    totalBuyUsd: toNumber(stat.total_buy_usd),
    totalSellUsd: toNumber(stat.total_sell_usd),
  };
}

export function normalizeTraders(response: CgTopTradersResponse): Trader[] {
  return (response.data.attributes.traders ?? []).map(normalizeTrader);
}

export function normalizeTrader(trader: CgTrader): Trader {
  return {
    address: trader.address,
    name: trader.name,
    label: trader.label,
    type: trader.type,
    realizedPnlUsd: toNumber(trader.realized_pnl_usd) ?? 0,
    unrealizedPnlUsd: toNumber(trader.unrealized_pnl_usd),
    tokenBalance: toNumber(trader.token_balance),
    averageBuyPriceUsd: toNumber(trader.average_buy_price_usd),
    averageSellPriceUsd: toNumber(trader.average_sell_price_usd),
    totalBuyCount: trader.total_buy_count ?? 0,
    totalSellCount: trader.total_sell_count ?? 0,
    boughtTokenAmount: toNumber(trader.total_buy_token_amount) ?? 0,
    soldTokenAmount: toNumber(trader.total_sell_token_amount) ?? 0,
    boughtUsd: toNumber(trader.total_buy_usd) ?? 0,
    soldUsd: toNumber(trader.total_sell_usd) ?? 0,
    explorerUrl: trader.explorer_url ?? null,
  };
}

export function normalizePools(response: CgTokenPoolsResponse): PoolSummary[] {
  return (response.data ?? []).map(normalizePool);
}

export function normalizePool(pool: CgPool): PoolSummary {
  const dex = pool.relationships?.dex?.data?.id ?? "unknown";
  return {
    address: pool.attributes.address,
    name: pool.attributes.name,
    dex,
    reserveUsd: toNumber(pool.attributes.reserve_in_usd),
    volume24hUsd: toNumber(pool.attributes.volume_usd?.h24 ?? null),
    createdAt: pool.attributes.pool_created_at ?? null,
    supportsLiquidityEvents: supportsLiquidityEvents(dex),
  };
}

export function supportsLiquidityEvents(dex: string): boolean {
  return /pumpswap|pump-swap|meteora-damm-v2/i.test(dex);
}

export function normalizeLiquidityEvents(
  response: CgLiquidityEventsResponse,
  poolAddress: string,
): LiquidityEvent[] {
  return (response.data ?? []).map((event: CgLiquidityEvent) => ({
    id: event.id,
    poolAddress,
    kind: event.attributes.kind,
    timestamp: Date.parse(event.attributes.block_timestamp),
    volumeUsd: toNumber(event.attributes.volume_in_usd) ?? 0,
    txHash: event.attributes.tx_hash,
    wallet: event.attributes.tx_from_address,
  }));
}

export function normalizeHolderHistory(response: CgHoldersChartResponse): HolderPoint[] {
  return (response.data.attributes.token_holders_list ?? [])
    .map(([timestamp, count]) => ({
      timestamp: Date.parse(timestamp),
      count: Number(count),
    }))
    .filter((point) => Number.isFinite(point.timestamp) && Number.isFinite(point.count))
    .sort((a, b) => a.timestamp - b.timestamp);
}

export function normalizeOhlcv(response: CgOhlcvResponse): OhlcvPoint[] {
  return (response.data.attributes.ohlcv_list ?? [])
    .map(([timestamp, open, high, low, close, volume]) => ({
      timestamp: timestamp * 1000,
      open,
      high,
      low,
      close,
      volume,
    }))
    .filter((point) => Number.isFinite(point.timestamp) && Number.isFinite(point.close))
    .sort((a, b) => a.timestamp - b.timestamp);
}

export function normalizeTrades(response: CgTradesResponse): TradeMarker[] {
  return (response.data ?? [])
    .map((trade: CgTrade) => ({
      id: trade.id,
      timestamp: Date.parse(trade.attributes.block_timestamp),
      kind: trade.attributes.kind,
      volumeUsd: toNumber(trade.attributes.volume_in_usd) ?? 0,
      txHash: trade.attributes.tx_hash,
      wallet: trade.attributes.tx_from_address,
    }))
    .filter((trade) => Number.isFinite(trade.timestamp))
    .sort((a, b) => b.timestamp - a.timestamp);
}
