import { Droplets } from "lucide-react";
import type { LiquidityEvent } from "@/lib/types/product";
import { formatCompactUsd } from "@/lib/format";
import { formatDate } from "@/lib/date";

export function LiquidityTimeline({ events }: { events: LiquidityEvent[] | null }) {
  if (!events || events.length === 0) {
    return (
      <div className="rounded-sm border border-dashed border-line bg-paper/50 p-4 text-xs leading-5 text-muted">
        No supported PumpSwap or Meteora DAMM v2 liquidity history was returned for this token.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {events.slice(0, 8).map((event) => (
        <div key={event.id} className="flex items-center justify-between gap-3 rounded-sm border border-line/70 bg-white/55 p-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${event.kind === "remove" ? "bg-danger/10 text-danger" : "bg-safe/10 text-safe"}`}>
              <Droplets className="size-3.5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold capitalize">{event.kind} liquidity</p>
              <p className="mt-0.5 font-mono text-[9px] text-muted">{formatDate(event.timestamp)}</p>
            </div>
          </div>
          <div className="text-right">
            <p className={`font-mono text-xs font-semibold ${event.kind === "remove" ? "text-danger" : "text-safe"}`}>{event.kind === "remove" ? "-" : "+"}{formatCompactUsd(event.volumeUsd)}</p>
            <p className="mt-0.5 font-mono text-[9px] text-muted/70">{event.txHash.slice(0, 8)}...</p>
          </div>
        </div>
      ))}
    </div>
  );
}
