export interface CgWalletBalancesResponse {
  data: {
    id: string;
    type: string;
    attributes: {
      wallet_address: string;
      total_value_usd: string | null;
      total_holdings: number;
      networks: Array<{
        network: string;
        value_usd: string;
        holdings: number;
        last_updated_at: string;
      }>;
      balances: CgBalance[];
    };
  };
}

export interface CgBalance {
  network: string;
  address: string;
  token_type: string;
  name: string;
  symbol: string;
  decimals: number;
  coingecko_coin_id: string | null;
  balance_raw: string;
  balance: string | null;
  price_usd: string | null;
  value_usd: string | null;
  h24_price_change_percentage: string | null;
  total_reserve_in_usd: string | null;
}

export interface CgWalletPnlResponse {
  data: {
    id: string;
    type: string;
    attributes: {
      wallet_address: string;
      total_realized_pnl_usd: string;
      total_unrealized_pnl_usd: string;
      total_tokens: number;
      networks: Array<{
        network: string;
        realized_pnl_usd: string;
        unrealized_pnl_usd: string;
        tokens: number;
      }>;
      token_stats: CgWalletTokenStat[];
    };
  };
}

export interface CgWalletTokenStat {
  network: string;
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  realized_pnl_usd: string | null;
  unrealized_pnl_usd: string | null;
  average_buy_price_usd: string | null;
  average_sell_price_usd: string | null;
  total_buy_count: number;
  total_sell_count: number;
  total_buy_token_amount: string | null;
  total_sell_token_amount: string | null;
  total_buy_usd: string | null;
  total_sell_usd: string | null;
}

export interface CgTopTradersResponse {
  data: {
    id: string;
    type: string;
    attributes: {
      traders: CgTrader[];
    };
  };
}

export interface CgTrader {
  address: string;
  name: string | null;
  label: string | null;
  type: string | null;
  realized_pnl_usd: string | null;
  unrealized_pnl_usd: string | null;
  token_balance: string | null;
  average_buy_price_usd: string | null;
  average_sell_price_usd: string | null;
  total_buy_count: number;
  total_sell_count: number;
  total_buy_token_amount: string | null;
  total_sell_token_amount: string | null;
  total_buy_usd: string | null;
  total_sell_usd: string | null;
  explorer_url?: string | null;
}

export interface CgTokenPoolsResponse {
  data: CgPool[];
  included?: Array<{
    id: string;
    type: string;
    attributes: Record<string, unknown>;
  }>;
}

export interface CgPool {
  id: string;
  type: string;
  attributes: {
    address: string;
    name: string;
    pool_created_at: string;
    base_token_price_usd: string | null;
    reserve_in_usd: string | null;
    volume_usd: {
      h24: string | null;
    } | null;
    price_change_percentage: {
      h24: string | null;
    } | null;
  };
  relationships: {
    base_token?: { data: { id: string } };
    quote_token?: { data: { id: string } };
    dex?: { data: { id: string } };
  };
}

export interface CgLiquidityEventsResponse {
  data: CgLiquidityEvent[];
  meta: {
    next_cursor: string | null;
  };
}

export interface CgLiquidityEvent {
  id: string;
  type: string;
  attributes: {
    block_number: number;
    tx_hash: string;
    tx_from_address: string;
    block_timestamp: string;
    kind: "add" | "remove";
    base_token_address: string;
    base_token_amount: string;
    quote_token_address: string;
    quote_token_amount: string;
    base_token_price_in_usd: string | null;
    quote_token_price_in_usd: string | null;
    volume_in_usd: string | null;
  };
}

export interface CgHoldersChartResponse {
  data: {
    id: string;
    type: string;
    attributes: {
      token_holders_list: Array<[string, number]>;
    };
  };
  meta?: {
    token?: {
      name?: string;
      symbol?: string;
      address?: string;
    };
  };
}

export interface CgOhlcvResponse {
  data: {
    id: string;
    type: string;
    attributes: {
      ohlcv_list: Array<[number, number, number, number, number, number]>;
    };
  };
  meta?: {
    base?: {
      name?: string;
      symbol?: string;
      address?: string;
    };
  };
}

export interface CgTradesResponse {
  data: CgTrade[];
  meta: {
    next_cursor: string | null;
  };
}

export interface CgTrade {
  id: string;
  type: string;
  attributes: {
    block_number: number;
    tx_hash: string;
    tx_from_address: string;
    from_token_amount: string;
    to_token_amount: string;
    price_from_in_currency_token: string | null;
    price_to_in_currency_token: string | null;
    price_from_in_usd: string | null;
    price_to_in_usd: string | null;
    block_timestamp: string;
    kind: "buy" | "sell";
    volume_in_usd: string | null;
    from_token_address: string;
    to_token_address: string;
  };
}

export interface CgTokenInfoResponse {
  data: {
    id: string;
    type: string;
    attributes: {
      address: string;
      name: string;
      symbol: string;
      decimals: number;
      image_url: string | null;
      coingecko_coin_id: string | null;
      description: string | null;
      websites: string[];
      discord_url: string | null;
      telegram_handle: string | null;
      twitter_handle: string | null;
    };
  };
}
