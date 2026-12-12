"use client";

import { ArrowUpRight, ChevronRight, Database, ShieldAlert } from "lucide-react";
import type { ScoredHolding } from "@/lib/types/product";
import { cn, formatCompactUsd, formatPercent } from "@/lib/format";
import { VERDICT_META } from "@/lib/verdicts";
import { ConfidenceBadge } from "@/components/portfolio/confidence-badge";

export function HoldingCard({
  holding,
  onInspect,
  onEvidence,
}: {
  holding: ScoredHolding;
  onInspect: (holding: ScoredHolding) => void;
  onEvidence: (holding: ScoredHolding) => void;
}) {
  const verdict = VERDICT_META[holding.score.verdict];
  const evidenceSignals = holding.score.signals.filter((signal) => signal.available).slice(0, 3);

  return (
    <article className="group relative overflow-hidden rounded-sm border border-line bg-white/75 p-4 shadow-card transition hover:-translate-y-0.5 hover:border-ink/25 hover:bg-white">
      <div className={cn("absolute inset-x-0 top-0 h-1", verdict.bar)} />
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-paper text-sm font-bold text-ink">
            {holding.symbol.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold tracking-[-0.02em]">{holding.symbol}</h3>
            <p className="truncate text-xs text-muted">{holding.name}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-mono text-2xl font-medium tracking-[-0.06em]">{holding.score.score ?? "—"}</p>
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">exposure</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className={cn("inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em]", verdict.tone)}>
          {verdict.label}
        </span>
        <ConfidenceBadge confidence={holding.score.confidence} />
      </div>

      <p className="mt-4 line-clamp-2 min-h-10 text-sm leading-5 text-ink/75">{holding.score.summary}</p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {evidenceSignals.length > 0 ? (
          evidenceSignals.map((signal) => (
            <span key={signal.id} className="rounded-full bg-black/[0.035] px-2.5 py-1 font-mono text-[10px] text-muted">
              {signal.formattedValue}
            </span>
          ))
        ) : (
          <span className="rounded-full bg-black/[0.035] px-2.5 py-1 text-[10px] text-muted">Sparse data</span>
        )}
      </div>

      <div className="mt-4 flex items-end justify-between gap-3 border-t border-line/80 pt-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Holding</p>
          <p className="mt-0.5 font-mono text-sm">{formatCompactUsd(holding.valueUsd)}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onEvidence(holding)}
            className="inline-flex size-8 items-center justify-center rounded-full border border-line text-muted transition hover:border-ink/25 hover:bg-paper hover:text-ink"
            aria-label={`View evidence for ${holding.symbol}`}
          >
            <Database className="size-3.5" />
          </button>
          <button
            onClick={() => onInspect(holding)}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-ink px-3 text-[10px] font-semibold text-white transition hover:bg-ink/85"
          >
            Inspect
            <ChevronRight className="size-3" />
          </button>
        </div>
      </div>

      {holding.warnings.length > 0 && (
        <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-4 text-muted">
          <ShieldAlert className="mt-0.5 size-3 shrink-0" />
          Some layers are unavailable. Inspect for coverage details.
        </p>
      )}

      <span className="pointer-events-none absolute right-3 top-3 opacity-0 transition group-hover:opacity-100">
        <ArrowUpRight className="size-3.5 text-muted" />
      </span>
    </article>
  );
}
