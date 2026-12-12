import { PublicKey } from "@solana/web3.js";

export function isSolanaAddress(value: string): boolean {
  if (!value || value.length < 32 || value.length > 44) return false;
  try {
    new PublicKey(value);
    return true;
  } catch {
    return false;
  }
}

export function normalizeAddress(value: string): string {
  return value.trim();
}
