import { NextResponse } from "next/server";
import { apiError, noStoreHeaders } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { getWalletPortfolio } from "@/lib/server/wallet";
import { isSolanaAddress, normalizeAddress } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: { address: string } }) {
  const address = normalizeAddress(decodeURIComponent(params.address));
  if (!isSolanaAddress(address)) {
    return NextResponse.json({ error: "INVALID_ADDRESS", message: "Enter a valid Solana wallet address." }, { status: 400 });
  }

  const limit = rateLimit(request, "wallet", 30);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Too many requests. Try again in a minute." },
      { status: 429, headers: { "retry-after": String(Math.ceil((limit.resetAt - Date.now()) / 1000)) } },
    );
  }

  try {
    const portfolio = await getWalletPortfolio(address);
    return NextResponse.json(
      {
        wallet: portfolio.wallet,
        totalValueUsd: portfolio.totalValueUsd,
        scoreableValueUsd: portfolio.scoreableValueUsd,
        totalHoldings: portfolio.holdings.length,
        pnlStatus: portfolio.pnlStatus,
        holdings: portfolio.holdings,
        warnings: portfolio.warnings,
        evidence: portfolio.evidence,
        fetchedAt: portfolio.fetchedAt,
      },
      { headers: noStoreHeaders() },
    );
  } catch (error) {
    return apiError(error, "Could not load this wallet.");
  }
}
