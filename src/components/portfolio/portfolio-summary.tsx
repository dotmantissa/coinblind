"use client";

import { ArrowUpRight, PieChart, Share2, ShieldAlert, WalletCards } from "lucide-react";
import type { PortfolioResponse } from "@/lib/types/product";
import { cn, formatCompactUsd, truncateAddress } from "@/lib/format";
import { VERDICT_META } from "@/lib/verdicts";
import { ConfidenceBadge } from "@/components/portfolio/confidence-badge";
import { LogoMark } from "@/components/logo-mark";

export function PortfolioSummary({ data, onShare }: { data: PortfolioResponse; onShare: () => void }) {
  const exposure = data.exitExposure;
  const exposureLabel = exposure === null ? "N/A" : `${exposure.toFixed(1)}%`;
  const riskBand = VERDICT_META[exposure === null ? "insufficient" : exposure >= 65 ? "high" : exposure >= 40 ? "mixed" : "low"];
  const pnlLabel = {
    available: "Wallet PnL is attached to analyzed tokens as cost-basis context.",
    empty: "Wallet PnL returned no token-level cost basis for this address.",
    unsupported: "Wallet PnL is not supported for this address. Exit scoring continues without it.",
    error: "Wallet PnL could not be loaded. Exit scoring continues without it.",
    not_requested: "Wallet PnL was not requested.",
  }[data.pnlStatus];

  return (
    <section className="overflow-hidden rounded-sm border border-ink/10 bg-ink text-paper shadow-card">
      <div className="grid gap-0 lg:grid-cols-[1.35fr_1fr]">
        <div className="relative overflow-hidden p-6 sm:p-8">
          <LogoMark framed={false} className="pointer-events-none absolute -bottom-14 -right-10 size-56 text-lime opacity-[0.07]" />
          <div className="absolute -right-16 -top-16 size-52 rounded-full border border-lime/20" />
          <div className="absolute -right-4 top-10 size-28 rounded-full border border-paper/10" />
          <div className="relative">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-paper/50">Wallet exit risk</span>
              <ConfidenceBadge confidence={data.confidence} className="border-paper/20 bg-paper/10 text-paper/70" />
            </div>
            <div className="mt-4 flex items-end gap-3">
              <p className="font-mono text-6xl font-medium tracking-[-0.09em] text-lime sm:text-7xl">{exposureLabel}</p>
              <span className="mb-2 font-mono text-xs text-paper/45">/ 100</span>
            </div>
            <p className="mt-3 max-w-lg text-sm leading-6 text-paper/65">
              Value-weighted across the analyzed holdings below. A higher score means more of the portfolio is in tokens with thin pool depth or heavy selling by profitable wallets.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button onClick={onShare} className="inline-flex h-10 items-center gap-2 rounded-full bg-lime px-4 text-xs font-bold text-ink transition hover:bg-lime/85">
                <Share2 className="size-3.5" />
                Share snapshot
              </button>
              <span className="inline-flex items-center gap-2 text-[11px] text-paper/50">
                <ArrowUpRight className="size-3.5" />
                {truncateAddress(data.wallet)}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 border-t border-paper/10 bg-paper/[0.035] lg:border-l lg:border-t-0">
          <Metric icon={<WalletCards className="size-4" />} label="Portfolio value" value={formatCompactUsd(data.totalValueUsd)} />
          <Metric icon={<PieChart className="size-4" />} label="Analyzed value" value={formatCompactUsd(data.scoredValueUsd)} />
          <Metric icon={<ShieldAlert className="size-4" />} label="High-risk holdings" value={String(data.highRiskCount)} tone={data.highRiskCount > 0 ? "text-danger" : "text-paper"} />
          <Metric icon={<WalletCards className="size-4" />} label="Analyzed holdings" value={`${data.holdings.length}/${data.totalHoldings}`} />
        </div>
      </div>

      <div className="border-t border-paper/10 px-6 py-4 sm:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="size-2 rounded-full bg-lime" />
            <p className="text-xs text-paper/60">{pnlLabel}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={cn("rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]", exposure !== null && exposure >= 65 ? VERDICT_META.high.tone : exposure !== null && exposure >= 40 ? VERDICT_META.mixed.tone : VERDICT_META.low.tone)}>
              {riskBand.label}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function Metric({ icon, label, value, tone = "text-paper" }: { icon: React.ReactNode; label: string; value: string; tone?: string }) {
  return (
    <div className="border-b border-paper/10 p-4 last:border-b-0 sm:p-5">
      <div className="flex items-center gap-2 text-paper/45">{icon}<span className="text-[9px] font-semibold uppercase tracking-[0.14em]">{label}</span></div>
      <p className={cn("mt-2 font-mono text-xl tracking-[-0.05em]", tone)}>{value}</p>
    </div>
  );
}
