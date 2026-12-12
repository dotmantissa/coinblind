"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { Activity, Database, Droplets, SearchX, Wallet, X } from "lucide-react";
import type { ScoredHolding, TokenReportResponse, WalletPnlStat } from "@/lib/types/product";
import { fetcher, tokenReportUrl } from "@/lib/api";
import { cn, formatCompactUsd, formatPercent, formatUsd } from "@/lib/format";
import { VERDICT_META } from "@/lib/verdicts";
import { ConfidenceBadge } from "@/components/portfolio/confidence-badge";
import { EvidenceDrawer } from "@/components/portfolio/evidence-drawer";
import { PriceChart, HolderChart } from "@/components/token/charts";
import { LiquidityTimeline } from "@/components/token/liquidity-timeline";
import { RecentSells } from "@/components/token/recent-sells";
import { WinnerPanel } from "@/components/token/winner-panel";
import { CoverageNotice } from "@/components/token/coverage-notice";
import { SignalsGrid } from "@/components/token/signals-grid";
import { LogoMark } from "@/components/logo-mark";

export function TokenReportPanel({ holding, onClose }: { holding: ScoredHolding | null; onClose: () => void }) {
  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const { data, error, isLoading } = useSWR<TokenReportResponse>(
    holding ? tokenReportUrl(holding) : null,
    fetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    if (holding) window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [holding, onClose]);

  if (!holding) return null;

  const score = data?.score ?? holding.score;
  const verdict = VERDICT_META[score.verdict];

  return (
    <div className="fixed inset-0 z-40 bg-ink/55 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`${holding.symbol} token report`}>
      <button className="absolute inset-0 cursor-default" onClick={onClose} aria-label="Close token report" />
      <div className="absolute inset-y-0 right-0 flex w-full max-w-5xl flex-col overflow-hidden border-l border-line bg-paper shadow-2xl">
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-paper/95 px-5 py-4 backdrop-blur sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-white text-sm font-bold">
              {holding.symbol.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted">Token report</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <h2 className="truncate text-xl font-semibold tracking-[-0.04em]">{holding.symbol}</h2>
                <span className="truncate text-sm text-muted">{holding.name}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LogoMark className="size-8" />
            <button onClick={() => setEvidenceOpen(true)} className="hidden h-9 items-center gap-2 rounded-full border border-line bg-white px-3 text-[10px] font-semibold text-muted transition hover:border-ink/25 hover:text-ink sm:inline-flex">
              <Database className="size-3.5" />
              Evidence
            </button>
            <button onClick={onClose} className="flex size-9 items-center justify-center rounded-full border border-line bg-white text-muted transition hover:border-ink/25 hover:text-ink" aria-label="Close token report">
              <X className="size-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          <section className="overflow-hidden rounded-sm border border-ink/10 bg-ink text-paper">
            <div className="grid gap-0 md:grid-cols-[1.2fr_1fr]">
              <div className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn("inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em]", verdict.tone)}>{verdict.label}</span>
                  <ConfidenceBadge confidence={score.confidence} className="border-paper/20 bg-paper/10 text-paper/70" />
                </div>
                <p className="mt-4 max-w-xl text-sm leading-6 text-paper/70">{score.summary}</p>
                <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.16em] text-paper/40">{score.coverage.profitableTraders} profitable wallets, {score.coverage.usableTraders} usable, {score.coverage.poolCount} pools</p>
              </div>
              <div className="flex items-center justify-between border-t border-paper/10 bg-paper/[0.035] p-5 md:border-l md:border-t-0 sm:p-6">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-paper/40">Exit risk score</p>
                  <p className="mt-1 font-mono text-5xl font-medium tracking-[-0.08em] text-lime">{score.score ?? "N/A"}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-paper/40">Your holding</p>
                  <p className="mt-1 font-mono text-lg text-paper">{formatCompactUsd(data?.holdingValueUsd ?? holding.valueUsd)}</p>
                  <p className={cn("mt-1 font-mono text-[10px]", (holding.change24h ?? 0) >= 0 ? "text-safe" : "text-danger")}>{formatPercent(holding.change24h)} 24h</p>
                </div>
              </div>
            </div>
          </section>

          {isLoading && <TokenReportSkeleton />}
          {error && (
            <div className="mt-4 flex items-start gap-3 rounded-sm border border-danger/20 bg-danger/5 p-4">
              <SearchX className="mt-0.5 size-4 shrink-0 text-danger" />
              <div>
                <p className="text-xs font-semibold">The token report could not load.</p>
                <p className="mt-1 text-xs leading-5 text-muted">{error.message}</p>
              </div>
            </div>
          )}

          {data && (
            <div className="mt-4 space-y-4">
              <CoverageNotice warnings={data.warnings} score={score} />

              {holding.walletPnl && (
                <Panel title="Your recorded cost basis" icon={<Wallet className="size-3.5" />}>
                  <CostBasis pnl={holding.walletPnl} />
                </Panel>
              )}

              <div className="grid gap-4 lg:grid-cols-2">
                <Panel title="Price and liquidity markers" icon={<Activity className="size-3.5" />}>
                  <PriceChart data={data.priceHistory ?? []} liquidityEvents={data.liquidityEvents} />
                </Panel>
                <Panel title="Holder count" icon={<Activity className="size-3.5" />}>
                  <HolderChart data={data.holders ?? []} />
                </Panel>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <Panel title="Liquidity events" icon={<Droplets className="size-3.5" />}>
                  <LiquidityTimeline events={data.liquidityEvents} />
                </Panel>
                <Panel title="Large recent sells" icon={<Droplets className="size-3.5" />}>
                  <RecentSells trades={data.trades} />
                </Panel>
              </div>

              <Panel title="Top profitable wallets" icon={<Activity className="size-3.5" />}>
                <WinnerPanel traders={data.traders} />
              </Panel>

              <Panel title="Score breakdown" icon={<Activity className="size-3.5" />}>
                <SignalsGrid score={score} />
              </Panel>

              <button onClick={() => setEvidenceOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-xs font-semibold text-muted transition hover:border-ink/25 hover:text-ink sm:hidden">
                <Database className="size-3.5" />
                Open API evidence
              </button>
            </div>
          )}
        </div>
      </div>

      <EvidenceDrawer
        open={evidenceOpen}
        title={`${holding.symbol} API evidence`}
        evidence={data?.evidence ?? holding.evidence}
        onClose={() => setEvidenceOpen(false)}
      />
    </div>
  );
}

function CostBasis({ pnl }: { pnl: WalletPnlStat }) {
  const hasData = [
    pnl.realizedPnlUsd,
    pnl.unrealizedPnlUsd,
    pnl.averageBuyPriceUsd,
    pnl.averageSellPriceUsd,
    pnl.totalBuyUsd,
    pnl.totalSellUsd,
  ].some((value) => value !== null);

  if (!hasData) {
    return <p className="text-xs leading-5 text-muted">CoinGecko returned no cost-basis fields for this token.</p>;
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <CostMetric label="Average buy" value={formatPrice(pnl.averageBuyPriceUsd)} />
        <CostMetric label="Average sell" value={formatPrice(pnl.averageSellPriceUsd)} />
        <CostMetric label="Realized PnL" value={formatCompactUsd(pnl.realizedPnlUsd)} tone={pnl.realizedPnlUsd} />
        <CostMetric label="Unrealized PnL" value={formatCompactUsd(pnl.unrealizedPnlUsd)} tone={pnl.unrealizedPnlUsd} />
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <CostMetric label="Buy / sell trades" value={`${pnl.totalBuyCount} / ${pnl.totalSellCount}`} />
        <CostMetric label="Traded volume" value={`${formatCompactUsd(pnl.totalBuyUsd)} bought`} />
      </div>
      <p className="mt-3 text-[10px] leading-4 text-muted">Wallet PnL is supplied by CoinGecko for context only. It does not change the exit risk score.</p>
    </div>
  );
}

function CostMetric({ label, value, tone = null }: { label: string; value: string; tone?: number | null }) {
  return (
    <div className="rounded-sm border border-line/70 bg-white/55 p-3">
      <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className={cn("mt-1 font-mono text-sm", tone === null ? "text-ink" : tone >= 0 ? "text-safe" : "text-danger")}>{value}</p>
    </div>
  );
}

function formatPrice(value: number | null) {
  return formatUsd(value, value !== null && Math.abs(value) < 1 ? 8 : 2);
}

function Panel({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-sm border border-line bg-white/65 p-4">
      <div className="mb-3 flex items-center gap-2 text-muted">
        {icon}
        <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em]">{title}</h3>
      </div>
      {children}
    </section>
  );
}

function TokenReportSkeleton() {
  return (
    <div className="mt-4 space-y-4">
      <div className="h-20 animate-pulse rounded-sm bg-black/[0.05]" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-64 animate-pulse rounded-sm bg-black/[0.05]" />
        <div className="h-64 animate-pulse rounded-sm bg-black/[0.05]" />
      </div>
    </div>
  );
}
