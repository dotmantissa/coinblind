import { NextResponse } from "next/server";
import { apiError, noStoreHeaders } from "@/lib/server/http";
import { buildPortfolioExposure } from "@/lib/server/portfolio";
import { rateLimit } from "@/lib/server/rate-limit";
import { isSolanaAddress, normalizeAddress } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: { address: string } }) {
  const address = normalizeAddress(decodeURIComponent(params.address));
  if (!isSolanaAddress(address)) {
    return NextResponse.json({ error: "INVALID_ADDRESS", message: "Enter a valid Solana wallet address." }, { status: 400 });
  }

  const limit = rateLimit(request, "wallet-exposure", 20);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Too many requests. Try again in a minute." },
      { status: 429, headers: { "retry-after": String(Math.ceil((limit.resetAt - Date.now()) / 1000)) } },
    );
  }

  try {
    const portfolio = await buildPortfolioExposure(address);
    return NextResponse.json(portfolio, { headers: noStoreHeaders() });
  } catch (error) {
    return apiError(error, "Could not calculate exit exposure for this wallet.");
  }
}
