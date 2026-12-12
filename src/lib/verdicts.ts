import type { Confidence, Verdict } from "@/lib/types/product";

export const VERDICT_META: Record<
  Verdict,
  { label: string; short: string; tone: string; bar: string; description: string }
> = {
  high: {
    label: "High exit risk",
    short: "High",
    tone: "border-danger/20 bg-danger/10 text-danger",
    bar: "bg-danger",
    description: "The position is large relative to visible pool depth and other exit signals are elevated.",
  },
  mixed: {
    label: "Mixed exit risk",
    short: "Mixed",
    tone: "border-warning/25 bg-warning/10 text-warning",
    bar: "bg-warning",
    description: "Some exit signals are elevated, but not enough to support a high-risk result.",
  },
  low: {
    label: "Low exit risk",
    short: "Low",
    tone: "border-safe/20 bg-safe/10 text-safe",
    bar: "bg-safe",
    description: "The available data does not show a strong exit-risk pattern.",
  },
  insufficient: {
    label: "Not enough data",
    short: "Unknown",
    tone: "border-line bg-black/[0.035] text-muted",
    bar: "bg-muted",
    description: "There is not enough usable data to produce a reliable result.",
  },
};

export const CONFIDENCE_META: Record<Confidence, { label: string; tone: string }> = {
  high: { label: "High confidence", tone: "border-safe/20 bg-safe/10 text-safe" },
  medium: { label: "Medium confidence", tone: "border-warning/25 bg-warning/10 text-warning" },
  low: { label: "Low confidence", tone: "border-line bg-black/[0.035] text-muted" },
};
