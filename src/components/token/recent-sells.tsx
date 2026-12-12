import { ArrowDownRight } from "lucide-react";
import type { TradeMarker } from "@/lib/types/product";
import { formatCompactUsd } from "@/lib/format";
import { formatDate } from "@/lib/date";

export function RecentSells({ trades }: { trades: TradeMarker[] | null }) {
  const sells = (trades ?? [])
    .filter((trade) => trade.kind === "sell")
    .sort((a, b) => b.volumeUsd - a.volumeUsd)
    .slice(0, 6);

  if (sells.length === 0) {
    return <p className="text-xs leading-5 text-muted">No large recent sells were returned for this token.</p>;
  }

  return (
    <div className="space-y-2">
      {sells.map((sell) => (
        <div key={sell.id} className="flex items-center justify-between gap-3 rounded-sm border border-line/70 bg-white/55 p-3">
          <div className="flex min-w-0 items-center gap-2">
            <ArrowDownRight className="size-3.5 shrink-0 text-danger" />
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold">{sell.wallet.slice(0, 4)}...{sell.wallet.slice(-4)}</p>
              <p className="mt-0.5 text-[9px] text-muted">{formatDate(sell.timestamp)}</p>
            </div>
          </div>
          <p className="font-mono text-xs font-semibold text-danger">{formatCompactUsd(sell.volumeUsd)}</p>
        </div>
      ))}
    </div>
  );
}
