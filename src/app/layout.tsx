import type { Metadata } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono, Syne } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { BackgroundPattern } from "@/components/background-pattern";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });
const display = Syne({ subsets: ["latin"], variable: "--font-display" });
const accent = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", variable: "--font-accent" });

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
    <html lang="en" className={`${inter.variable} ${mono.variable} ${display.variable} ${accent.variable}`}>
      <body className="font-sans antialiased">
        <BackgroundPattern />
        <Providers>
          <div className="relative z-10">{children}</div>
        </Providers>
      </body>
    </html>
  );
}
