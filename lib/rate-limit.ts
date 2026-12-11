import 'server-only';

/*
  A per-instance, in-memory request counter, for public write paths.

  It does not stop an attacker spread across many addresses and many server instances: the
  Vercel Firewall rate-limit rule and the database-backed caps in each route do that. What it
  stops is one connection hammering a form, which is the cheap and common abuse, at no cost:
  no table, no extra round trip.

  The key is usually an IP address. It lives only in this Map, for at most one window, and is
  never written anywhere.
*/

const buckets = new Map<string, Map<string, { count: number; first: number }>>();

/** True when `key` has used more than `max` hits in `windowMs` on the named bucket. */
export function overLimit(bucket: string, key: string, max: number, windowMs: number): boolean {
  let hits = buckets.get(bucket);
  if (!hits) {
    hits = new Map();
    buckets.set(bucket, hits);
  }
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || now - entry.first > windowMs) {
    hits.set(key, { count: 1, first: now });
    /* Keep the map from growing without bound on a long-lived instance. */
    if (hits.size > 5000) {
      for (const [k, v] of Array.from(hits)) if (now - v.first > windowMs) hits.delete(k);
    }
    return false;
  }
  entry.count += 1;
  return entry.count > max;
}

/** The client's address as Vercel reports it (it overwrites x-forwarded-for), or null. */
export function ipFromHeaders(headers: Headers): string | null {
  const forwarded = headers.get('x-forwarded-for');
  return forwarded?.split(',')[0].trim() || headers.get('x-real-ip') || null;
}
