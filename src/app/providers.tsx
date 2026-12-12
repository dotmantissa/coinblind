"use client";

import dynamic from "next/dynamic";

const WalletShell = dynamic(
  () => import("@/components/providers/wallet-provider").then((module) => module.WalletShell),
  { ssr: false },
);

export function Providers({ children }: { children: React.ReactNode }) {
  return <WalletShell>{children}</WalletShell>;
}
