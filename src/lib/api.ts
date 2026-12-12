export async function fetcher<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store" });
  const body = await response.json();
  if (!response.ok) {
    throw new Error(body?.message || "Request failed.");
  }
  return body as T;
}

export function tokenAutopsyUrl(token: {
  address: string;
  name: string;
  symbol: string;
  valueUsd: number | null;
}) {
  const params = new URLSearchParams({
    name: token.name,
    symbol: token.symbol,
  });
  if (token.valueUsd !== null && token.valueUsd !== undefined) {
    params.set("valueUsd", String(token.valueUsd));
  }
  return `/api/token/${encodeURIComponent(token.address)}/autopsy?${params.toString()}`;
}
