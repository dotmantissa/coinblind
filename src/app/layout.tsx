import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "Exit Liquidity — Solana wallet exit exposure",
  description:
    "See whether your Solana holdings are exposed to tokens whose top profitable wallets have already sold and whose pools may be too thin to exit.",
  metadataBase: new URL("https://coinblind.vercel.app"),
  openGraph: {
    title: "Exit Liquidity",
    description:
      "See who already sold before you try to. A Solana wallet exit-exposure check powered by CoinGecko API.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
