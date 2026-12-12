import { AlertTriangle } from "lucide-react";
import type { TokenScore } from "@/lib/types/product";

export function CoverageNotice({ warnings, score }: { warnings: string[]; score: TokenScore }) {
  const items = [...warnings, ...score.notAssessed];
  if (items.length === 0) return null;

  return (
    <div className="rounded-sm border border-warning/20 bg-warning/5 p-4">
      <div className="flex items-center gap-2">
        <AlertTriangle className="size-3.5 text-warning" />
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-warning">Coverage notes</p>
      </div>
      <ul className="mt-2 space-y-1.5 text-[11px] leading-5 text-ink/70">
        {items.slice(0, 8).map((item) => <li key={item}>• {item}</li>)}
      </ul>
    </div>
  );
}
