import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { LogoMark } from "@/components/logo-mark";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group inline-flex items-center gap-3">
      <LogoMark className="size-8 shrink-0" />
      <span className="flex flex-col leading-none">
        <span className={compact ? "font-display text-sm font-bold tracking-[-0.025em]" : "font-display text-lg font-bold tracking-[-0.035em]"}>
          Coinblind
        </span>
        {!compact && (
          <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
            Solana wallet analysis
          </span>
        )}
      </span>
      <ArrowUpRight className="size-3.5 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </Link>
  );
}
