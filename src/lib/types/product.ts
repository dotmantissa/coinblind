export type Confidence = "high" | "medium" | "low";
export type Verdict = "high" | "mixed" | "low" | "insufficient";
export type EvidenceSource = "live" | "cached";
export type PnlStatus = "available" | "empty" | "unsupported" | "error" | "not_requested";

export interface EvidenceMeta {
  endpoint: string;
  path: string;
  fetchedAt: string;
  cached: boolean;
  source: EvidenceSource;
}

export interface Signal {
  id: string;
  label: string;
  formattedValue: string;
  risk: number;
  weight: number;
  available: boolean;
  detail: string;
  endpoint?: string;
}

export interface ScoreCoverage {
  profitableTraders: number;
  usableTraders: number;
  poolCount: number;
  hasBagShare: boolean;
  hasLiquidityHistory: boolean;
  hasHolderHistory: boolean;
  hasPnl: boolean;
}

export interface TokenScore {
  score: number | null;
  verdict: Verdict;
  confidence: Confidence;
  signals: Signal[];
  notAssessed: string[];
  summary: string;
  coverage: ScoreCoverage;
}

export interface Holding {
  address: string;
  symbol: string;
  name: string;
  imageUrl: string | null;
  valueUsd: number | null;
  balance: number | null;
  priceUsd: number | null;
  change24h: number | null;
  reserveUsd: number | null;
  isNative: boolean;
  isStablecoin: boolean;
  isWrappedNative: boolean;
}

export interface WalletPnlStat {
  address: string;
  name: string;
  symbol: string;
  realizedPnlUsd: number | null;
  unrealizedPnlUsd: number | null;
  averageBuyPriceUsd: number | null;
  averageSellPriceUsd: number | null;
  totalBuyCount: number;
  totalSellCount: number;
  totalBuyTokenAmount: number | null;
  totalSellTokenAmount: number | null;
  totalBuyUsd: number | null;
  totalSellUsd: number | null;
}

export interface WalletPortfolio {
  wallet: string;
  totalValueUsd: number;
  scoreableValueUsd: number;
  holdings: Holding[];
  pnlByToken: Map<string, WalletPnlStat>;
  pnlStatus: PnlStatus;
  evidence: EvidenceMeta[];
  warnings: string[];
  fetchedAt: string;
}

export interface Trader {
  address: string;
  name: string | null;
  label: string | null;
  type: string | null;
  realizedPnlUsd: number;
  unrealizedPnlUsd: number | null;
  tokenBalance: number | null;
  averageBuyPriceUsd: number | null;
  averageSellPriceUsd: number | null;
  totalBuyCount: number;
  totalSellCount: number;
  boughtTokenAmount: number;
  soldTokenAmount: number;
  boughtUsd: number;
  soldUsd: number;
  explorerUrl: string | null;
}

export interface PoolSummary {
  address: string;
  name: string;
  dex: string;
  reserveUsd: number | null;
  volume24hUsd: number | null;
  createdAt: string | null;
  supportsLiquidityEvents: boolean;
}

export interface LiquidityEvent {
  id: string;
  poolAddress: string;
  kind: "add" | "remove";
  timestamp: number;
  volumeUsd: number;
  txHash: string;
  wallet: string;
}

export interface TradeMarker {
  id: string;
  timestamp: number;
  kind: "buy" | "sell";
  volumeUsd: number;
  txHash: string;
  wallet: string;
}

export interface HolderPoint {
  timestamp: number;
  count: number;
}

export interface OhlcvPoint {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TokenInfo {
  address: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
}

export interface TokenExitData {
  token: TokenInfo;
  traders: Trader[] | null;
  pools: PoolSummary[];
  poolLiquidityUsd: number | null;
  liquidityEvents: LiquidityEvent[] | null;
  holders: HolderPoint[] | null;
  priceHistory: OhlcvPoint[] | null;
  trades: TradeMarker[] | null;
  evidence: EvidenceMeta[];
  warnings: string[];
  fetchedAt: string;
}

export interface ScoredHolding extends Holding {
  score: TokenScore;
  walletPnl: WalletPnlStat | null;
  evidence: EvidenceMeta[];
  warnings: string[];
}

export interface UnscoredHolding extends Holding {
  reason: string;
}

export interface PortfolioResponse {
  wallet: string;
  totalValueUsd: number;
  scoreableValueUsd: number;
  scoredValueUsd: number;
  exitExposure: number | null;
  confidence: Confidence;
  holdings: ScoredHolding[];
  unscored: UnscoredHolding[];
  totalHoldings: number;
  highRiskCount: number;
  pnlStatus: PnlStatus;
  warnings: string[];
  evidence: EvidenceMeta[];
  fetchedAt: string;
}

export interface TokenReportResponse extends TokenExitData {
  score: TokenScore;
  holdingValueUsd: number | null;
}

export interface ApiError {
  error: string;
  message: string;
  retryable?: boolean;
}
