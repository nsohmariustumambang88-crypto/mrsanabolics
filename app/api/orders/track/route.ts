import { NextResponse } from 'next/server';
import { clientIp } from '@/lib/ip-hash';
import { findTrackedOrder } from '@/lib/orders/tracking';

/*
  POST /api/orders/track — the "Track your order" form.

  Takes an order number and the email it was placed with, and answers with the reduced order
  view from lib/orders/tracking.ts, or one sentence that does not say which half was wrong.

  - POST, not a page with the email in the address: an address with ?email= ends up in browser
    history, server logs and the analytics referrer of the next site visited.
  - Rate limited per IP (in memory, per instance, like the enquiry form). Guessing needs both an
    order number and the matching email, so this is a brake on scripts rather than the only lock.
  - A filled `website` field (the honeypot every public form here carries) gets the same
    "not found" a person with a typo gets.
  - Nothing is written. It runs only when somebody presses the button, so it is not one of the
    background calls the Vercel allowance rule forbids.
*/

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 12;
const hits = new Map<string, { count: number; first: number }>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || now - entry.first > WINDOW_MS) {
    hits.set(key, { count: 1, first: now });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_PER_WINDOW;
}

const NOT_FOUND =
  'We could not find an order with that number and email. Check both against your order email, or message us and we will look it up.';

export async function POST(request: Request) {
  if (rateLimited(clientIp(request) ?? 'local')) {
    return NextResponse.json(
      { error: 'Too many lookups from this connection. Wait a few minutes and try again.' },
      { status: 429 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    reference?: unknown;
    email?: unknown;
    website?: unknown;
  } | null;

  const reference = typeof body?.reference === 'string' ? body.reference.slice(0, 40) : '';
  const email = typeof body?.email === 'string' ? body.email.slice(0, 200) : '';
  if (!reference.trim() || !email.trim()) {
    return NextResponse.json({ error: 'Enter your order number and the email you ordered with.' }, { status: 400 });
  }
  if (typeof body?.website === 'string' && body.website.trim()) {
    return NextResponse.json({ error: NOT_FOUND }, { status: 404 });
  }

  try {
    const order = await findTrackedOrder(reference, email);
    if (!order) return NextResponse.json({ error: NOT_FOUND }, { status: 404 });
    return NextResponse.json({ order }, { headers: { 'cache-control': 'no-store' } });
  } catch {
    return NextResponse.json(
      { error: 'We could not look your order up just now. Try again in a minute.' },
      { status: 503 }
    );
  }
}
