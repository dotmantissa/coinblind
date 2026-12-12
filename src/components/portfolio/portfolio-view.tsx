"use client";

import { useState } from "react";
import type { PortfolioResponse, ScoredHolding } from "@/lib/types/product";
import { formatCompactUsd, truncateAddress } from "@/lib/format";
import { EvidenceDrawer } from "@/components/portfolio/evidence-drawer";
import { HoldingCard } from "@/components/portfolio/holding-card";
import { PortfolioSummary } from "@/components/portfolio/portfolio-summary";

export function PortfolioView({
  data,
  onInspect,
  onShare,
}: {
  data: PortfolioResponse;
  onInspect: (holding: ScoredHolding) => void;
  onShare: () => void;
}) {
  const [evidenceHolding, setEvidenceHolding] = useState<ScoredHolding | null>(null);
  const visibleUnscored = data.unscored.slice(0, 10);

  return (
    <div className="space-y-6">
      <PortfolioSummary data={data} onShare={onShare} />

      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">Token results</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-[-0.04em]">Holdings by exit risk</h2>
        </div>
        <p className="hidden max-w-xs text-right text-xs leading-5 text-muted sm:block">
          Sorted by exit-risk score. The highest-value holdings are analyzed first to keep the report fast.
        </p>
      </div>

      {data.holdings.length === 0 ? (
        <div className="rounded-sm border border-line bg-white/70 p-8 text-center">
          <p className="text-sm font-semibold">No holdings could be analyzed.</p>
          <p className="mt-2 text-sm text-muted">The wallet may only hold native assets, stablecoins, or tokens with no usable market data.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.holdings.map((holding) => (
            <HoldingCard
              key={holding.address}
              holding={holding}
              onInspect={onInspect}
              onEvidence={setEvidenceHolding}
            />
          ))}
        </div>
      )}

      {data.warnings.length > 0 && (
        <div className="rounded-sm border border-warning/20 bg-warning/5 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-warning">Data gaps</p>
          <ul className="mt-2 space-y-1 text-xs leading-5 text-ink/70">
            {data.warnings.slice(0, 4).map((warning) => <li key={warning}>- {warning}</li>)}
          </ul>
        </div>
      )}

      {data.unscored.length > 0 && (
        <details className="rounded-sm border border-line bg-white/60 p-4">
          <summary className="cursor-pointer list-none text-sm font-semibold">
            Not analyzed <span className="ml-2 font-mono text-xs text-muted">{data.unscored.length}</span>
          </summary>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {visibleUnscored.map((holding) => (
              <div key={`${holding.address}-${holding.symbol}`} className="flex items-start justify-between gap-3 rounded-sm border border-line/70 bg-paper/60 p-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold">{holding.symbol}</p>
                  <p className="mt-0.5 text-[10px] leading-4 text-muted">{holding.reason}</p>
                  <p className="mt-1 font-mono text-[9px] text-muted/70">{truncateAddress(holding.address, 5, 4)}</p>
                </div>
                <p className="shrink-0 font-mono text-xs">{formatCompactUsd(holding.valueUsd)}</p>
              </div>
            ))}
          </div>
          {data.unscored.length > visibleUnscored.length && (
            <p className="mt-3 text-[10px] text-muted">Showing the first {visibleUnscored.length} holdings outside the analysis set.</p>
          )}
        </details>
      )}

      <EvidenceDrawer
        open={Boolean(evidenceHolding)}
        title={`${evidenceHolding?.symbol ?? "Token"} API sources`}
        evidence={evidenceHolding?.evidence ?? []}
        onClose={() => setEvidenceHolding(null)}
      />
    </div>
  );
}
