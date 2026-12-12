import type { Confidence } from "@/lib/types/product";
import { CONFIDENCE_META } from "@/lib/verdicts";
import { cn } from "@/lib/format";

export function ConfidenceBadge({ confidence, className }: { confidence: Confidence; className?: string }) {
  const meta = CONFIDENCE_META[confidence];
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]", meta.tone, className)}>
      {meta.label}
    </span>
  );
}
