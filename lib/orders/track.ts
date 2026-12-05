/*
  What the "Track your order" page shows, shared by the server lookup (lib/orders/tracking.ts)
  and the page's client component. A plain module, so both sides import the same shape.

  The order a visitor sees here is deliberately smaller than the order staff see:

  - the destination is the city and country only. Knowing an order number and an email is
    enough to open this page, and both travel in emails that get forwarded, so the street
    address, the phone number and the name are left out;
  - the internal notes, the event log, the payment ids and addresses are never sent. The payment
    is described by its method and state, and the button opens the payment page that already
    exists for the order;
  - the discount is an amount, not the code.
*/

export const TRACK_STEPS = ['placed', 'paid', 'packed', 'shipped', 'delivered'] as const;
export type TrackStep = (typeof TRACK_STEPS)[number];

export const TRACK_STEP_LABEL: Record<TrackStep, string> = {
  placed: 'Order placed',
  paid: 'Payment confirmed',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
};

export type TrackStatus = 'NEW' | 'CONFIRMED' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

/** How far along each status is, as an index into TRACK_STEPS. Cancelled sits outside the line. */
export const STEP_REACHED: Record<Exclude<TrackStatus, 'CANCELLED'>, number> = {
  NEW: 0,
  CONFIRMED: 1,
  PACKED: 2,
  SHIPPED: 3,
  DELIVERED: 4,
};

/**
 * Where the money stands, for an order that is still NEW.
 * - waiting: nothing received yet
 * - detected: NOWPayments has seen the crypto payment and is waiting for it to complete
 * - screenshot: a Cash App screenshot was uploaded and is being checked
 * - manual: bank transfer, or an order recorded by staff; the details come by email
 * - paid: the order is past NEW
 */
export type TrackPaymentState = 'waiting' | 'detected' | 'screenshot' | 'manual' | 'paid';

export type TrackedOrder = {
  reference: string;
  status: TrackStatus;
  /** ISO dates. A milestone with no recorded date is null even when the order is past it. */
  dates: Record<TrackStep, string | null> & { cancelled: string | null };
  items: {
    name: string;
    /** Null when the product has since been removed from the shop. */
    href: string | null;
    image: string | null;
    quantity: number;
    lineTotal: number;
  }[];
  subtotal: number;
  discount: number;
  shipping: number;
  shippingMethod: string | null;
  total: number;
  /** "Lagos, NG" — never the street. */
  destination: string;
  payment: {
    /** "Bitcoin (BTC)", "Cash App", "Bank transfer"; null for an order recorded by staff. */
    label: string | null;
    state: TrackPaymentState;
    /** The order's own payment page, while there is still something to do on it. */
    payUrl: string | null;
  };
};

/**
 * The order number as the shop writes it. People paste it with spaces, in lower case, or
 * without the MRA- prefix; all of those find the order.
 */
export function normaliseReference(input: string): string {
  const compact = input.trim().toUpperCase().replace(/\s+/g, '');
  if (!compact) return '';
  return compact.startsWith('MRA-') ? compact : `MRA-${compact.replace(/^MRA/, '').replace(/^-/, '')}`;
}
