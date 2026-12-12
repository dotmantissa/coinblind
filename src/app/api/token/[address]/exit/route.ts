import { NextResponse } from "next/server";
import { apiError, noStoreHeaders } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { getTokenExitData } from "@/lib/server/token";
import { scoreToken } from "@/lib/scoring/exit-exposure";
import { toNumber } from "@/lib/format";
import { isSolanaAddress, normalizeAddress } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: { address: string } }) {
  const address = normalizeAddress(decodeURIComponent(params.address));
  if (!isSolanaAddress(address)) {
    return NextResponse.json({ error: "INVALID_ADDRESS", message: "Enter a valid Solana token address." }, { status: 400 });
  }

  const limit = rateLimit(request, "token-exit", 60);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Too many requests. Try again in a minute." },
      { status: 429 },
    );
  }

  const url = new URL(request.url);
  const holdingValueUsd = toNumber(url.searchParams.get("valueUsd"));

  try {
    const data = await getTokenExitData(address);
    const score = scoreToken({
      holdingValueUsd,
      poolLiquidityUsd: data.poolLiquidityUsd,
      poolCount: data.pools.length,
      traders: data.traders,
      liquidityEvents: data.liquidityEvents,
      holders: null,
      priceHistory: null,
    });
    return NextResponse.json({ ...data, score, holdingValueUsd, walletPnl: null }, { headers: noStoreHeaders() });
  } catch (error) {
    return apiError(error, "Could not load token exit data.");
  }
}
