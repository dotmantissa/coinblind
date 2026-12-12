"use client";

import { Database, ExternalLink, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { EvidenceMeta } from "@/lib/types/product";
import { formatDate } from "@/lib/date";

export function EvidenceDrawer({
  open,
  title,
  evidence,
  onClose,
}: {
  open: boolean;
  title: string;
  evidence: EvidenceMeta[];
  onClose: () => void;
}) {
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    if (open) window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function copy(path: string) {
    await navigator.clipboard?.writeText(path);
    setCopied(path);
    window.setTimeout(() => setCopied(null), 1400);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="API evidence">
      <button className="absolute inset-0 cursor-default" onClick={onClose} aria-label="Close evidence" />
      <div className="relative max-h-[88vh] w-full max-w-2xl overflow-hidden rounded-t-xl border border-line bg-paper shadow-2xl sm:rounded-xl">
        <div className="flex items-start justify-between border-b border-line px-5 py-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">Evidence trail</p>
            <h2 className="mt-1 text-lg font-semibold tracking-[-0.03em]">{title}</h2>
          </div>
          <button onClick={onClose} className="rounded-full border border-line p-2 text-muted transition hover:bg-white hover:text-ink" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        <div className="max-h-[calc(88vh-80px)] overflow-y-auto p-5">
          <p className="mb-4 text-sm leading-6 text-muted">
            Every verdict is built from these CoinGecko responses. The API key stays server-side; this view only exposes the request path and response metadata.
          </p>
          {evidence.length === 0 ? (
            <div className="rounded-sm border border-line bg-white/60 p-4 text-sm text-muted">No evidence records were returned for this query.</div>
          ) : (
            <div className="space-y-2">
              {evidence.map((item) => (
                <div key={`${item.endpoint}-${item.path}`} className="rounded-sm border border-line bg-white/70 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2">
                      <Database className="mt-0.5 size-4 shrink-0 text-muted" />
                      <div className="min-w-0">
                        <p className="truncate font-mono text-[11px] font-semibold text-ink">{item.endpoint}</p>
                        <p className="mt-1 break-all font-mono text-[10px] leading-5 text-muted">{item.path}</p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-black/[0.04] px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
                      {item.cached ? "cached" : "live"}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3 border-t border-line/70 pt-2">
                    <span className="text-[10px] text-muted">{formatDate(item.fetchedAt)}</span>
                    <button onClick={() => copy(item.path)} className="inline-flex items-center gap-1 text-[10px] font-semibold text-ink/70 hover:text-ink">
                      {copied === item.path ? "Copied" : "Copy path"}
                      <ExternalLink className="size-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
