import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { BackgroundPattern } from "@/components/background-pattern";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "Coinblind | Solana wallet exit risk",
  description:
    "Check a Solana wallet for tokens with thin liquidity and heavy selling by profitable wallets.",
  openGraph: {
    title: "Coinblind",
    description:
      "See who sold before you did. A read-only Solana wallet report powered by CoinGecko API.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body className="font-sans antialiased">
        <BackgroundPattern />
        <Providers>
          <div className="relative z-10">{children}</div>
        </Providers>
      </body>
    </html>
  );
}
