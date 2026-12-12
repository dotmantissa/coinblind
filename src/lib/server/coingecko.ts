import "server-only";

import type { EvidenceMeta } from "@/lib/types/product";

const BASE_URL = "https://pro-api.coingecko.com/api/v3";
const DEFAULT_TIMEOUT_MS = 12_000;
const DEFAULT_TTL_MS = 300_000;

type CacheEntry = {
  data: unknown;
  fetchedAt: number;
  expiresAt: number;
};

const memoryCache = new Map<string, CacheEntry>();

export type CoinGeckoErrorCode =
  | "MISSING_API_KEY"
  | "UPSTREAM_UNAUTHORIZED"
  | "UPSTREAM_RATE_LIMITED"
  | "UPSTREAM_TIMEOUT"
  | "UPSTREAM_BAD_REQUEST"
  | "UPSTREAM_UNAVAILABLE";

export class CoinGeckoError extends Error {
  code: CoinGeckoErrorCode;
  status: number | null;
  retryable: boolean;

  constructor(code: CoinGeckoErrorCode, message: string, status: number | null = null) {
    super(message);
    this.name = "CoinGeckoError";
    this.code = code;
    this.status = status;
    this.retryable = code === "UPSTREAM_RATE_LIMITED" || code === "UPSTREAM_TIMEOUT";
  }
}

function getApiKey(): string {
  const key = process.env.COINGECKO_API_KEY?.trim();
  if (!key) {
    throw new CoinGeckoError("MISSING_API_KEY", "CoinGecko API key is not configured.");
  }
  return key;
}

function endpointName(path: string): string {
  return path.split("?")[0] ?? path;
}

function evidence(path: string, fetchedAt: number, cached: boolean): EvidenceMeta {
  return {
    endpoint: endpointName(path),
    path,
    fetchedAt: new Date(fetchedAt).toISOString(),
    cached,
    source: cached ? "cached" : "live",
  };
}

async function parseError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as {
      error?: string;
      message?: string;
      status?: { error_message?: string };
    };
    return body.status?.error_message ?? body.message ?? body.error ?? response.statusText;
  } catch {
    return response.statusText || "Upstream request failed.";
  }
}

function errorForStatus(status: number, message: string): CoinGeckoError {
  if (status === 401 || status === 403) {
    return new CoinGeckoError("UPSTREAM_UNAUTHORIZED", "CoinGecko rejected the API credentials.", status);
  }
  if (status === 429) {
    return new CoinGeckoError("UPSTREAM_RATE_LIMITED", "CoinGecko rate limit reached.", status);
  }
  if (status >= 400 && status < 500) {
    return new CoinGeckoError("UPSTREAM_BAD_REQUEST", message || "CoinGecko rejected the request.", status);
  }
  return new CoinGeckoError("UPSTREAM_UNAVAILABLE", message || "CoinGecko is temporarily unavailable.", status);
}

export interface CgRequestOptions {
  ttlMs?: number;
  timeoutMs?: number;
  revalidate?: number;
  retries?: number;
}

export async function cgGet<T>(
  path: string,
  options: CgRequestOptions = {},
): Promise<{ data: T; evidence: EvidenceMeta }> {
  const apiKey = getApiKey();
  const now = Date.now();
  const cacheEntry = memoryCache.get(path);

  if (cacheEntry && cacheEntry.expiresAt > now) {
    return {
      data: cacheEntry.data as T,
      evidence: evidence(path, cacheEntry.fetchedAt, true),
    };
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const ttlMs = options.ttlMs ?? DEFAULT_TTL_MS;
  const retries = options.retries ?? 1;
  let lastError: CoinGeckoError | null = null;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(`${BASE_URL}${path}`, {
        headers: {
          accept: "application/json",
          "x-cg-pro-api-key": apiKey,
        },
        signal: AbortSignal.timeout(timeoutMs),
        next: { revalidate: options.revalidate ?? Math.max(1, Math.floor(ttlMs / 1000)) },
      });

      if (!response.ok) {
        const message = await parseError(response);
        const error = errorForStatus(response.status, message);
        if (!error.retryable || attempt === retries) throw error;
        lastError = error;
      } else {
        const data = (await response.json()) as T;
        const fetchedAt = Date.now();
        memoryCache.set(path, { data, fetchedAt, expiresAt: fetchedAt + ttlMs });
        return { data, evidence: evidence(path, fetchedAt, false) };
      }
    } catch (error) {
      if (error instanceof CoinGeckoError) {
        lastError = error;
        if (!error.retryable || attempt === retries) throw error;
      } else if (error instanceof DOMException && error.name === "TimeoutError") {
        lastError = new CoinGeckoError("UPSTREAM_TIMEOUT", "CoinGecko request timed out.", null);
        if (attempt === retries) throw lastError;
      } else {
        lastError = new CoinGeckoError(
          "UPSTREAM_UNAVAILABLE",
          error instanceof Error ? error.message : "CoinGecko request failed.",
          null,
        );
        if (attempt === retries) throw lastError;
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)));
  }

  throw lastError ?? new CoinGeckoError("UPSTREAM_UNAVAILABLE", "CoinGecko request failed.");
}

export function clearCoinGeckoCache() {
  memoryCache.clear();
}
