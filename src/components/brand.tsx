import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group inline-flex items-center gap-3">
      <span className="flex size-8 items-center justify-center rounded-sm bg-ink text-xs font-semibold tracking-[-0.04em] text-lime">
        EL
      </span>
      <span className="flex flex-col leading-none">
        <span className={compact ? "text-sm font-semibold tracking-[-0.03em]" : "text-lg font-semibold tracking-[-0.04em]"}>
          Exit Liquidity
        </span>
        {!compact && (
          <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
            Solana exit exposure
          </span>
        )}
      </span>
      <ArrowUpRight className="size-3.5 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </Link>
  );
}
