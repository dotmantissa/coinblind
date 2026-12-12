import type { TokenScore } from "@/lib/types/product";
import { cn } from "@/lib/format";

export function SignalsGrid({ score }: { score: TokenScore }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {score.signals.map((signal) => (
        <div key={signal.id} className="rounded-sm border border-line/70 bg-white/55 p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{signal.label}</p>
              <p className={cn("mt-1 text-xs font-semibold", signal.available ? "text-ink" : "text-muted/60")}>{signal.formattedValue}</p>
            </div>
            <span className="font-mono text-[10px] text-muted">{signal.available ? `${signal.risk}/100` : "n/a"}</span>
          </div>
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-line/70">
            <div className={cn("h-full rounded-full", signal.risk >= 65 ? "bg-danger" : signal.risk >= 40 ? "bg-warning" : "bg-safe")} style={{ width: `${signal.available ? signal.risk : 0}%` }} />
          </div>
          <p className="mt-2 line-clamp-2 text-[10px] leading-4 text-muted">{signal.detail}</p>
        </div>
      ))}
    </div>
  );
}
