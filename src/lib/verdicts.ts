import type { Confidence, Verdict } from "@/lib/types/product";

export const VERDICT_META: Record<
  Verdict,
  { label: string; short: string; tone: string; bar: string; description: string }
> = {
  high: {
    label: "High exit exposure",
    short: "High",
    tone: "border-danger/20 bg-danger/10 text-danger",
    bar: "bg-danger",
    description: "Your position is large relative to visible depth and the surrounding evidence points to a crowded exit.",
  },
  mixed: {
    label: "Mixed exit risk",
    short: "Mixed",
    tone: "border-warning/25 bg-warning/10 text-warning",
    bar: "bg-warning",
    description: "Some exit signals are elevated, but the evidence is not strong enough for a high-exposure verdict.",
  },
  low: {
    label: "No strong exit signal",
    short: "Low",
    tone: "border-safe/20 bg-safe/10 text-safe",
    bar: "bg-safe",
    description: "The visible evidence does not show a strong exit-liquidity pattern.",
  },
  insufficient: {
    label: "Not enough data",
    short: "Unknown",
    tone: "border-line bg-black/[0.035] text-muted",
    bar: "bg-muted",
    description: "The system cannot make a confident call from the available data.",
  },
};

export const CONFIDENCE_META: Record<Confidence, { label: string; tone: string }> = {
  high: { label: "High confidence", tone: "border-safe/20 bg-safe/10 text-safe" },
  medium: { label: "Medium confidence", tone: "border-warning/25 bg-warning/10 text-warning" },
  low: { label: "Low confidence", tone: "border-line bg-black/[0.035] text-muted" },
};
