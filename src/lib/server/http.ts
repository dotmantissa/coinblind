import { NextResponse } from "next/server";
import { CoinGeckoError } from "@/lib/server/coingecko";
import type { ApiError } from "@/lib/types/product";

export function apiError(error: unknown, fallback = "Request failed.") {
  if (error instanceof CoinGeckoError) {
    const status =
      error.code === "MISSING_API_KEY"
        ? 500
        : error.code === "UPSTREAM_RATE_LIMITED"
          ? 429
          : error.code === "UPSTREAM_UNAUTHORIZED"
            ? 502
            : 502;
    return NextResponse.json<ApiError>(
      { error: error.code, message: error.message, retryable: error.retryable },
      { status },
    );
  }

  return NextResponse.json<ApiError>(
    {
      error: "INTERNAL_ERROR",
      message: error instanceof Error ? error.message : fallback,
    },
    { status: 500 },
  );
}

export function noStoreHeaders() {
  return {
    "cache-control": "no-store, max-age=0",
  };
}
