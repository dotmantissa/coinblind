import { describe, expect, it } from "vitest";
import { normalizeHolding, supportsLiquidityEvents } from "@/lib/server/normalize";
import { isSolanaAddress } from "@/lib/validation";
import type { CgBalance } from "@/lib/types/coingecko";

const balance: CgBalance = {
  network: "solana",
  address: "So11111111111111111111111111111111111111112",
  token_type: "spl",
  name: "Wrapped SOL",
  symbol: "SOL",
  decimals: 9,
  coingecko_coin_id: "wrapped-solana",
  balance_raw: "1500000000",
  balance: null,
  price_usd: null,
  value_usd: null,
  h24_price_change_percentage: null,
  total_reserve_in_usd: null,
};

describe("normalizeHolding", () => {
  it("falls back to balance_raw when balance is null", () => {
    const holding = normalizeHolding(balance);
    expect(holding.balance).toBe(1.5);
    expect(holding.isWrappedNative).toBe(true);
  });
});

describe("supportsLiquidityEvents", () => {
  it("accepts supported Solana DEXes", () => {
    expect(supportsLiquidityEvents("meteora-damm-v2")).toBe(true);
    expect(supportsLiquidityEvents("pumpswap")).toBe(true);
  });

  it("rejects unsupported DEXes", () => {
    expect(supportsLiquidityEvents("raydium")).toBe(false);
    expect(supportsLiquidityEvents("orca")).toBe(false);
  });
});

describe("isSolanaAddress", () => {
  it("accepts a base58 Solana address", () => {
    expect(isSolanaAddress("9PHm2cYU8DhwBrbRsqqAjhW9uXVrNR1RaLsvo9oGVeaq")).toBe(true);
  });

  it("rejects malformed addresses", () => {
    expect(isSolanaAddress("0x123")).toBe(false);
    expect(isSolanaAddress("not-a-wallet")).toBe(false);
  });
});
