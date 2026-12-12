import { NextResponse } from "next/server";
import { noStoreHeaders } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      configured: Boolean(process.env.COINGECKO_API_KEY?.trim()),
      version: "1",
    },
    { headers: noStoreHeaders() },
  );
}
