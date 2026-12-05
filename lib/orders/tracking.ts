import 'server-only';

import { prisma } from '@/lib/prisma';
import { paymentMethodFromNotes, parseCryptoNote } from '@/lib/checkout/order-notes';
import { proofToken } from '@/lib/checkout/cashapp';
import { CRYPTO_DETECTED_EVENT, legacyCryptoDueAt } from '@/lib/orders/payment-deadline';
import { STATUS_LABEL } from '@/lib/orders/orders';
import { normaliseReference, type TrackedOrder } from '@/lib/orders/track';

/*
  The lookup behind "Track your order" (/track-order).

  An order is shown only to someone who gives BOTH its number and the email it was placed with.
  A wrong number and a wrong email get the same answer (null), so the form cannot be used to
  find out which order numbers exist or whose they are. What is returned is the reduced view
  described in lib/orders/track.ts, never the order row.

  Read-only: looking an order up changes nothing, records nothing and sends nothing.
*/

const COIN: Record<string, string> = { BTC: 'Bitcoin (BTC)', ETH: 'Ethereum (ETH)' };

const regionName = (() => {
  try {
    const names = new Intl.DisplayNames(['en'], { type: 'region' });
    return (code: string) => {
      try {
        return names.of(code) ?? code;
      } catch {
        return code;
      }
    };
  } catch {
    return (code: string) => code;
  }
})();

export async function findTrackedOrder(referenceInput: string, emailInput: string): Promise<TrackedOrder | null> {
  const reference = normaliseReference(referenceInput);
  const email = emailInput.trim().toLowerCase();
  if (!reference || !email) return null;

  const order = await prisma.order.findUnique({
    where: { reference },
    select: {
      reference: true,
      status: true,
      notes: true,
      shipCity: true,
      shipCountry: true,
      subtotal: true,
      discountTotal: true,
      shipping: true,
      shippingMethod: true,
      total: true,
      createdAt: true,
      confirmedAt: true,
      shippedAt: true,
      cancelledAt: true,
      contact: { select: { email: true } },
      items: {
        orderBy: { createdAt: 'asc' },
        select: {
          name: true,
          slug: true,
          quantity: true,
          lineTotal: true,
          product: { select: { slug: true, images: true } },
        },
      },
      events: { orderBy: { occurredAt: 'asc' }, select: { summary: true, occurredAt: true } },
      _count: { select: { paymentProofs: true } },
    },
  });

  if (!order || order.contact.email.trim().toLowerCase() !== email) return null;

  /* Packed and Delivered have no stamp column; the first status event that reached them dates them. */
  const reached = (label: string) =>
    order.events.find((e) => e.summary.startsWith('Status moved from ') && e.summary.endsWith(` to ${label}.`))
      ?.occurredAt ?? null;
  const iso = (d: Date | null) => (d ? d.toISOString() : null);

  const method = paymentMethodFromNotes(order.notes);
  const crypto = method === 'crypto' ? parseCryptoNote(order.notes) : null;
  const label =
    method === 'crypto'
      ? COIN[crypto?.asset ?? ''] ?? 'Crypto'
      : method === 'cashapp'
        ? 'Cash App'
        : method === 'bank_transfer'
          ? 'Bank transfer'
          : null;

  let state: TrackedOrder['payment']['state'] = 'paid';
  let payUrl: string | null = null;
  if (order.status === 'NEW') {
    const ref = encodeURIComponent(order.reference);
    if (method === 'crypto' && crypto) {
      state = order.events.some((e) => e.summary === CRYPTO_DETECTED_EVENT) ? 'detected' : 'waiting';
      /* NOWPayments expires an unpaid address after 7 days; past that the page has nothing to pay. */
      if (legacyCryptoDueAt(order.createdAt).getTime() > Date.now()) {
        payUrl = `/checkout/payment-confirmation?order=${ref}`;
      }
    } else if (method === 'cashapp') {
      state = order._count.paymentProofs > 0 ? 'screenshot' : 'waiting';
      payUrl = `/checkout/payment-confirmation?order=${ref}&t=${encodeURIComponent(proofToken(order.reference))}`;
    } else {
      state = 'manual';
    }
  }

  return {
    reference: order.reference,
    status: order.status,
    dates: {
      placed: order.createdAt.toISOString(),
      paid: iso(order.confirmedAt),
      packed: iso(reached(STATUS_LABEL.PACKED)),
      shipped: iso(order.shippedAt),
      delivered: iso(reached(STATUS_LABEL.DELIVERED)),
      cancelled: iso(order.cancelledAt),
    },
    items: order.items.map((i) => ({
      name: i.name,
      href: i.product ? `/product/${i.product.slug}` : null,
      image: i.product?.images[0] ?? null,
      quantity: i.quantity,
      lineTotal: Number(i.lineTotal),
    })),
    subtotal: Number(order.subtotal),
    discount: Number(order.discountTotal),
    shipping: Number(order.shipping),
    shippingMethod: order.shippingMethod,
    total: Number(order.total),
    destination: [order.shipCity?.trim(), order.shipCountry ? regionName(order.shipCountry.trim()) : '']
      .filter(Boolean)
      .join(', '),
    payment: { label, state, payUrl },
  };
}
