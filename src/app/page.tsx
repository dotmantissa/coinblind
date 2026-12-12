"use client";

import { useCallback, useEffect, useState } from "react";
import useSWR from "swr";
import {
  ArrowRight,
  BarChart3,
  Database,
  Droplets,
  LockKeyhole,
  Radar,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import type { PortfolioResponse, ScoredHolding } from "@/lib/types/product";
import { fetcher } from "@/lib/api";
import { isSolanaAddress } from "@/lib/validation";
import { Brand } from "@/components/brand";
import { WalletEntry } from "@/components/wallet-entry";
import { PortfolioView } from "@/components/portfolio/portfolio-view";
import { AutopsyPanel } from "@/components/autopsy/autopsy-panel";
import { ShareCard } from "@/components/share/share-card";

const SAMPLE_WALLET = "HLneoeGwK8guET3bqt7PbdidbnNYTMj7n3S6Bb6juez7";

export default function HomePage() {
  const [address, setAddress] = useState<string | null>(null);
  const [inspected, setInspected] = useState<ScoredHolding | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const { data, error, isLoading } = useSWR<PortfolioResponse>(
    address ? `/api/wallet/${encodeURIComponent(address)}/exposure` : null,
    fetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );

  useEffect(() => {
    const wallet = new URLSearchParams(window.location.search).get("wallet")?.trim();
    if (wallet && isSolanaAddress(wallet)) setAddress(wallet);
  }, []);

  const handleAddress = useCallback((next: string) => {
    setAddress(next);
    setInspected(null);
  }, []);

  return (
    <main className="min-h-screen">
      <header className="border-b border-line/80 bg-paper/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-6">
          <Brand compact={Boolean(address)} />
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-line bg-white/60 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted sm:inline-flex">
              <LockKeyhole className="size-3" />
              Read-only
            </span>
            {address ? (
              <button onClick={() => setAddress(null)} className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-white px-3 text-[10px] font-semibold text-ink transition hover:border-ink/25">
                <Wallet className="size-3.5" />
                New check
              </button>
            ) : (
              <a href="https://github.com/dotmantissa/coinblind" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-white px-3 text-[10px] font-semibold text-ink transition hover:border-ink/25">
                Source
                <ArrowRight className="size-3.5" />
              </a>
            )}
          </div>
        </div>
      </header>

      {!address ? (
        <Landing onAddress={handleAddress} />
      ) : (
        <section className="mx-auto max-w-6xl px-5 py-6 sm:px-6 sm:py-8">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">Wallet report</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-[-0.04em] sm:text-3xl">Exit exposure</h1>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Address</p>
              <p className="mt-1 font-mono text-[10px] text-ink/70">{address.slice(0, 5)}…{address.slice(-5)}</p>
            </div>
          </div>

          {isLoading && <PortfolioSkeleton />}
          {error && <PortfolioError message={error.message} />}
          {data && <PortfolioView data={data} onInspect={setInspected} onShare={() => setShareOpen(true)} />}
        </section>
      )}

      <footer className="mx-auto max-w-6xl px-5 pb-8 pt-10 sm:px-6">
        <div className="flex flex-col gap-3 border-t border-line pt-5 text-[10px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>Data by CoinGecko API. Onchain reads are public and read-only.</p>
          <p className="font-mono uppercase tracking-[0.12em]">Built for Long Tail · Solana</p>
        </div>
      </footer>

      <AutopsyPanel holding={inspected} onClose={() => setInspected(null)} />
      {data && <ShareCard open={shareOpen} data={data} onClose={() => setShareOpen(false)} />}
    </main>
  );
}

function Landing({ onAddress }: { onAddress: (address: string) => void }) {
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-12 pt-10 sm:px-6 sm:pb-20 sm:pt-16 lg:grid-cols-[1.12fr_0.88fr] lg:gap-14">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white/50 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
            <span className="size-1.5 rounded-full bg-lime" />
            Solana wallet intelligence
          </div>
          <h1 className="mt-6 max-w-3xl text-5xl font-semibold leading-[0.95] tracking-[-0.065em] sm:text-7xl">
            See who already sold before you try to.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-muted sm:text-lg">
            Exit Liquidity measures how much of your portfolio sits behind crowded exits, thin visible liquidity, and profitable wallets that have already sold.
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
            <Feature icon={<Radar className="size-3.5" />} label="Bag share vs pool depth" />
            <Feature icon={<BarChart3 className="size-3.5" />} label="Winner sell-through" />
            <Feature icon={<Droplets className="size-3.5" />} label="Liquidity drain" />
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button onClick={() => onAddress(SAMPLE_WALLET)} className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white/70 px-4 text-xs font-semibold text-ink transition hover:border-ink/25 hover:bg-white">
              <Sparkles className="size-3.5" />
              Try a high-exposure sample
            </button>
            <span className="text-[11px] text-muted">No signature. No transaction. No custody.</span>
          </div>
        </div>
        <div className="relative">
          <div className="absolute -left-3 top-8 hidden size-16 rounded-full border border-ink/10 lg:block" />
          <div className="absolute -bottom-4 right-2 hidden h-24 w-32 rotate-6 rounded-sm border border-ink/10 bg-lime/40 lg:block" />
          <div className="relative rounded-sm border border-ink/15 bg-ink p-3 shadow-2xl">
            <div className="mb-3 flex items-center justify-between px-1">
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-paper/45">Wallet check</p>
              <span className="flex items-center gap-1 text-[9px] text-paper/45"><LockKeyhole className="size-3" /> read only</span>
            </div>
            <div className="rounded-sm bg-paper p-1">
              <WalletEntry onAddress={onAddress} />
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-white/35">
        <div className="mx-auto grid max-w-6xl gap-0 px-5 sm:px-6 md:grid-cols-3">
          <Principle number="01" title="Depth first" body="Position size is compared with visible top-pool liquidity, not a vague risk score." />
          <Principle number="02" title="Evidence, not vibes" body="Every verdict opens to the CoinGecko endpoints behind it, including missing coverage." />
          <Principle number="03" title="Honest uncertainty" body="Low-confidence calls are gray. The app would rather say “not enough data” than invent a safe verdict." />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">One question</p>
            <h2 className="mt-2 max-w-xl text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">Who is left to buy your bag?</h2>
          </div>
          <ShieldCheck className="hidden size-10 text-ink/20 sm:block" />
        </div>
        <div className="mt-7 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Measure icon={<Wallet className="size-4" />} title="Bag share" body="How large each holding is relative to visible pool depth." />
          <Measure icon={<BarChart3 className="size-4" />} title="Winner sell-through" body="How much the top profitable wallets have sold relative to what they bought." />
          <Measure icon={<Droplets className="size-4" />} title="Liquidity drain" body="Whether supported pools are losing more liquidity than they are gaining." />
          <Measure icon={<Database className="size-4" />} title="Coverage" body="Counts, nulls, and unsupported layers stay visible, not hidden behind a score." />
        </div>
      </section>
    </>
  );
}

function Feature({ icon, label }: { icon: React.ReactNode; label: string }) {
  return <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/60 px-2.5 py-1 font-mono text-[9px] text-muted">{icon}{label}</span>;
}

function Principle({ number, title, body }: { number: string; title: string; body: string }) {
  return (
    <div className="border-b border-line py-6 last:border-b-0 md:border-b-0 md:border-r md:px-6 md:first:pl-0 md:last:border-r-0 md:last:pr-0">
      <p className="font-mono text-[10px] text-muted/60">{number}</p>
      <h3 className="mt-2 text-sm font-semibold">{title}</h3>
      <p className="mt-2 max-w-xs text-xs leading-5 text-muted">{body}</p>
    </div>
  );
}

function Measure({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-sm border border-line bg-white/60 p-4">
      <span className="flex size-9 items-center justify-center rounded-full bg-lime/30 text-ink">{icon}</span>
      <h3 className="mt-4 text-sm font-semibold">{title}</h3>
      <p className="mt-2 text-xs leading-5 text-muted">{body}</p>
    </div>
  );
}

function PortfolioSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-64 animate-pulse rounded-sm bg-ink/10" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => <div key={index} className="h-64 animate-pulse rounded-sm bg-black/[0.05]" />)}
      </div>
    </div>
  );
}

function PortfolioError({ message }: { message: string }) {
  return (
    <div className="rounded-sm border border-danger/20 bg-danger/5 p-6">
      <p className="text-sm font-semibold text-danger">Could not load this wallet.</p>
      <p className="mt-2 text-sm leading-6 text-muted">{message}</p>
      <p className="mt-3 text-xs text-muted">The wallet may have no Solana activity, or the upstream data source may be rate-limited. Try another wallet or retry in a minute.</p>
    </div>
  );
}
