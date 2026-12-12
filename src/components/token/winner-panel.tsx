import { ExternalLink } from "lucide-react";
import type { Trader } from "@/lib/types/product";
import { formatCompactUsd, truncateAddress } from "@/lib/format";

export function WinnerPanel({ traders }: { traders: Trader[] | null }) {
  const top = (traders ?? [])
    .filter((trader) => trader.realizedPnlUsd > 0 && trader.boughtTokenAmount > 0)
    .sort((a, b) => b.realizedPnlUsd - a.realizedPnlUsd)
    .slice(0, 8);

  if (top.length === 0) {
    return <p className="text-xs leading-5 text-muted">Top trader data is unavailable for this token.</p>;
  }

  return (
    <div className="space-y-2">
      {top.map((trader) => {
        const soldShare = Math.min(1, trader.soldTokenAmount / trader.boughtTokenAmount);
        return (
          <div key={trader.address} className="rounded-sm border border-line/70 bg-white/55 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="font-mono text-[11px] font-semibold">{truncateAddress(trader.address, 5, 4)}</span>
                {trader.explorerUrl && (
                  <a href={trader.explorerUrl} target="_blank" rel="noreferrer" className="text-muted hover:text-ink" aria-label="Open trader in explorer">
                    <ExternalLink className="size-3" />
                  </a>
                )}
              </div>
              <span className="font-mono text-[11px] font-semibold text-safe">+{formatCompactUsd(trader.realizedPnlUsd)}</span>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line/70">
                <div className="h-full rounded-full bg-ink" style={{ width: `${soldShare * 100}%` }} />
              </div>
              <span className="font-mono text-[9px] text-muted">{Math.round(soldShare * 100)}% sold</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
