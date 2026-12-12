"use client";

import { Check, Copy, Share2, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { PortfolioResponse } from "@/lib/types/product";
import { cn } from "@/lib/format";
import { VERDICT_META } from "@/lib/verdicts";
import { ConfidenceBadge } from "@/components/portfolio/confidence-badge";

export function ShareCard({ open, data, onClose }: { open: boolean; data: PortfolioResponse; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const top = [...data.holdings].sort((a, b) => (b.score.score ?? 0) - (a.score.score ?? 0))[0];
  const verdict = VERDICT_META[top?.score.verdict ?? "insufficient"];

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    if (open) window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const summary = `My Solana Exit Exposure is ${data.exitExposure ?? "—"}/100. Top offender: ${top?.symbol ?? "none"} — ${top?.score.summary ?? "No scored holdings"}. Checked with Exit Liquidity, data by CoinGecko API.`;

  async function copy() {
    await navigator.clipboard?.writeText(summary);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  async function share() {
    if (navigator.share) {
      await navigator.share({ title: "My Exit Exposure", text: summary });
      return;
    }
    await copy();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Share snapshot">
      <button className="absolute inset-0 cursor-default" onClick={onClose} aria-label="Close share card" />
      <div className="relative w-full max-w-lg">
        <div className="overflow-hidden rounded-lg border border-ink/10 bg-paper shadow-2xl">
          <div className="bg-ink p-6 text-paper">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-paper/45">Exit Liquidity</p>
                <p className="mt-2 text-sm font-medium text-paper/75">My wallet exit exposure</p>
              </div>
              <div className="flex size-9 items-center justify-center rounded-full bg-lime text-xs font-bold text-ink">EL</div>
            </div>
            <div className="mt-6 flex items-end gap-2">
              <p className="font-mono text-7xl font-medium tracking-[-0.1em] text-lime">{data.exitExposure ?? "—"}</p>
              <span className="mb-3 font-mono text-xs text-paper/40">/ 100</span>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <ConfidenceBadge confidence={data.confidence} className="border-paper/20 bg-paper/10 text-paper/70" />
              {top && <span className={cn("rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em]", verdict.tone)}>{top.symbol} · {verdict.short}</span>}
            </div>
            <p className="mt-5 text-sm leading-6 text-paper/70">{top?.score.summary ?? "No scoreable holdings were found."}</p>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-4">
            <p className="font-mono text-[10px] text-muted">Data by CoinGecko API · No wallet address shared</p>
            <button onClick={onClose} className="flex size-8 items-center justify-center rounded-full border border-line text-muted hover:text-ink" aria-label="Close">
              <X className="size-4" />
            </button>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-center gap-2">
          <button onClick={share} className="inline-flex h-10 items-center gap-2 rounded-full bg-lime px-4 text-xs font-bold text-ink transition hover:bg-lime/85">
            <Share2 className="size-3.5" />
            Share snapshot
          </button>
          <button onClick={copy} className="inline-flex h-10 items-center gap-2 rounded-full border border-paper/30 bg-ink/60 px-4 text-xs font-semibold text-paper transition hover:bg-ink/80">
            {copied ? <Check className="size-3.5 text-lime" /> : <Copy className="size-3.5" />}
            {copied ? "Copied" : "Copy text"}
          </button>
        </div>
      </div>
    </div>
  );
}
