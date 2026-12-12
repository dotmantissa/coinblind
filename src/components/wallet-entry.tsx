"use client";

import { useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { ArrowRight, LockKeyhole, Wallet } from "lucide-react";
import { isSolanaAddress } from "@/lib/validation";
import { cn } from "@/lib/format";

export function WalletEntry({
  onAddress,
  loading,
  compact = false,
}: {
  onAddress: (address: string) => void;
  loading?: boolean;
  compact?: boolean;
}) {
  const { publicKey, connected } = useWallet();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (publicKey) {
      setValue(publicKey.toBase58());
      onAddress(publicKey.toBase58());
    }
  }, [publicKey, onAddress]);

  function submit(candidate = value) {
    const address = candidate.trim();
    if (!isSolanaAddress(address)) {
      setError("Enter a valid Solana wallet address.");
      return;
    }
    setError(null);
    onAddress(address);
  }

  return (
    <div className={cn("w-full", compact ? "" : "rounded-sm border border-line bg-white/75 p-5 shadow-card backdrop-blur")}>
      {!compact && (
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold">Check a wallet</p>
            <p className="mt-1 text-xs leading-5 text-muted">Read-only. No signature. No transaction.</p>
          </div>
          <span className="flex size-9 items-center justify-center rounded-full bg-lime/35 text-ink">
            <Wallet className="size-4" />
          </span>
        </div>
      )}

      <div className={cn("flex gap-2", compact ? "flex-col sm:flex-row" : "flex-col")}>
        <div className="relative flex-1">
          <input
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") submit();
            }}
            placeholder="Paste a Solana wallet address"
            spellCheck={false}
            className="h-12 w-full rounded-sm border border-line bg-paper/70 px-4 font-mono text-xs outline-none transition focus:border-ink focus:bg-white"
            aria-label="Solana wallet address"
          />
        </div>
        <button
          type="button"
          onClick={() => submit()}
          disabled={loading}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-sm bg-ink px-5 text-sm font-semibold text-white transition hover:bg-ink/85 disabled:cursor-wait disabled:opacity-60"
        >
          {loading ? "Reading wallet" : "Check wallet"}
          {!loading && <ArrowRight className="size-4" />}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <WalletMultiButton className="!h-10 !rounded-full !bg-ink !px-4 !text-xs" />
        <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
          <LockKeyhole className="size-3" />
          We only read public wallet data
        </span>
      </div>

      {connected && (
        <p className="mt-3 font-mono text-[11px] text-muted">
          Connected: {publicKey?.toBase58().slice(0, 4)}...{publicKey?.toBase58().slice(-4)}
        </p>
      )}
      {error && <p className="mt-3 text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}
