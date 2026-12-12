import { describe, expect, it } from "vitest";
import { aggregateConfidence, scoreToken } from "@/lib/scoring/exit-exposure";
import type { HolderPoint, LiquidityEvent, OhlcvPoint, Trader } from "@/lib/types/product";

function trader(index: number, soldRatio = 0.9): Trader {
  return {
    address: `trader-${index}`,
    name: null,
    label: null,
    type: null,
    realizedPnlUsd: 1_000,
    unrealizedPnlUsd: null,
    tokenBalance: null,
    averageBuyPriceUsd: 1,
    averageSellPriceUsd: 1.2,
    totalBuyCount: 10,
    totalSellCount: 10,
    boughtTokenAmount: 1_000,
    soldTokenAmount: 1_000 * soldRatio,
    boughtUsd: 1_000,
    soldUsd: 1_200,
    explorerUrl: null,
  };
}

const holders: HolderPoint[] = [
  { timestamp: 1, count: 1_200 },
  { timestamp: 2, count: 900 },
];

const priceHistory: OhlcvPoint[] = [
  { timestamp: 1, open: 1, high: 1, low: 1, close: 1, volume: 1 },
  { timestamp: 2, open: 1, high: 1, low: 1, close: 0.7, volume: 1 },
];

const liquidityEvents: LiquidityEvent[] = [
  { id: "add", poolAddress: "pool", kind: "add", timestamp: 1, volumeUsd: 100, txHash: "a", wallet: "w" },
  { id: "remove", poolAddress: "pool", kind: "remove", timestamp: 2, volumeUsd: 900, txHash: "b", wallet: "w" },
];

describe("scoreToken", () => {
  it("returns a high-exposure verdict when depth, winners, liquidity, and holders all point the same way", () => {
    const score = scoreToken({
      holdingValueUsd: 10_000,
      poolLiquidityUsd: 100_000,
      poolCount: 3,
      traders: Array.from({ length: 20 }, (_, index) => trader(index, 0.9)),
      liquidityEvents,
      holders,
      priceHistory,
    });

    expect(score.confidence).toBe("high");
    expect(score.verdict).toBe("high");
    expect(score.score).toBeGreaterThanOrEqual(65);
  });

  it("does not mark a tiny bag as high risk just because winners sold", () => {
    const score = scoreToken({
      holdingValueUsd: 100,
      poolLiquidityUsd: 1_000_000,
      poolCount: 3,
      traders: Array.from({ length: 20 }, (_, index) => trader(index, 0.99)),
      liquidityEvents: null,
      holders,
      priceHistory,
    });

    expect(score.verdict).not.toBe("high");
    expect(score.score).toBeLessThan(65);
  });

  it("returns insufficient data when no core signal is available", () => {
    const score = scoreToken({
      holdingValueUsd: null,
      poolLiquidityUsd: null,
      poolCount: 0,
      traders: null,
      liquidityEvents: null,
      holders: null,
      priceHistory: null,
    });

    expect(score.score).toBeNull();
    expect(score.verdict).toBe("insufficient");
    expect(score.confidence).toBe("low");
  });

  it("caps sold/bought ratios above 100%", () => {
    const score = scoreToken({
      holdingValueUsd: 10_000,
      poolLiquidityUsd: 100_000,
      poolCount: 3,
      traders: Array.from({ length: 20 }, (_, index) => trader(index, 2)),
      liquidityEvents,
      holders,
      priceHistory,
    });
    const winnerSignal = score.signals.find((signal) => signal.id === "winner-sell-through");
    expect(winnerSignal?.risk).toBe(100);
  });
});

describe("aggregateConfidence", () => {
  it("returns low for an empty portfolio", () => {
    expect(aggregateConfidence([])).toBe("low");
  });
});
