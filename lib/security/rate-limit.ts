import "server-only";
import { headers } from "next/headers";

/**
 * Fixed-window in-memory rate limiter for public submissions.
 * NOTE: per server instance. On Vercel, combine with Vercel WAF rate-limiting rules
 * (see docs/DEPLOYMENT.md) or swap this implementation for a shared store (e.g. Upstash Redis).
 */
const buckets = new Map<string, { count: number; reset: number }>();

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim();
}

export function rateLimitKey(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || entry.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

export async function rateLimit(action: string, limit = 5, windowMs = 60_000): Promise<boolean> {
  return rateLimitKey(`${action}:${await clientIp()}`, limit, windowMs);
}
