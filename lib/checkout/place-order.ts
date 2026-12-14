import 'server-only';

import { cookies, headers } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { ipFromHeaders, overLimit } from '@/lib/rate-limit';
import { createOrder } from '@/lib/orders/orders';
import { quoteDelivery } from '@/lib/delivery';
import { markBasketOrdered } from '@/lib/basket';
import { formatCheckoutNote, PAYMENT_METHOD_LABEL } from '@/lib/checkout/order-notes';
import { checkPhone } from '@/lib/checkout/phone';
import { cashAppDetails, proofToken, type CashAppDetails } from '@/lib/checkout/cashapp';
import { paymentDeadlineFor } from '@/lib/orders/payment-deadline';

export type CheckoutSubmitInput = {
  email: string;
  firstName: string;
  lastName: string;
  /** For the courier. Required, and checked again here with the form's own rule. */
  phone: string;
  country: string;
  cart: Array<{ productId: string; quantity: number }>;
  shipping: {
    line1: string;
    city: string;
    /*
      The checkout stopped asking for an apartment line and a postal code in November 2026 (the
      owner's decision). Both are still accepted, so a checkout tab opened before that deploy
      can place its order, but neither is required.
    */
    line2?: string;
    postcode?: string;
  };
  shippingMethod?: string;
  discountCode?: string;
  /** The summary showed Friday 5% applied. Not an amount: the server decides that itself. */
  fridayExpected?: boolean;
  paymentMethod?: string;
  cryptoAsset?: string;
};

/**
 * `cashApp` is set for a Cash App order: what the "Order placed" screen needs to show the
 * $Cashtag and take the screenshot. The total is the server's, not the basket's.
 */
export type CheckoutResult =
  | {
      ok: true;
      reference: string;
      cashApp?: CashAppDetails & { token: string; total: number; dueAt: string | null };
    }
  | { ok: false; error: string };

/*
  The one path a storefront order takes into the database, whichever way it is paid.

  It used to live in the `submitCheckout` server action, which the crypto route also called. A
  server action can be called by any browser, so a crypto order could be placed through it with
  no NOWPayments invoice behind it — the customer saw "Order placed" and had no way to pay. The
  action (app/checkout/checkout-actions.ts) now refuses crypto and calls this; only
  /api/crypto/checkout places a crypto order, and it creates the invoice straight after.

  The browser sends no money figure: prices come from the database, shipping from the delivery
  zones, the discount is re-evaluated in createOrder.
*/

/*
  Limits on order creation (7 December 2026). Every storefront order writes rows, emails the
  shop an alert through Resend's daily quota, and for crypto asks NOWPayments for an invoice, so
  a script posting checkouts in a loop could fill the order list with fakes, use up the day's
  email allowance (real order confirmations would then fail) and get the NOWPayments key
  throttled. Real volume is a few orders a day, so these caps sit far above it:
  - one connection: 6 orders per 10 minutes (in memory, per server instance);
  - one email address: 6 orders per hour;
  - the whole shop: 30 storefront orders per 10 minutes.
  Free-text fields have length caps, and a basket is limited in lines and quantity per line.
*/
const PER_IP_MAX = 6;
const PER_IP_WINDOW_MS = 10 * 60 * 1000;
const PER_EMAIL_MAX = 6;
const PER_EMAIL_WINDOW_MS = 60 * 60 * 1000;
const SHOP_MAX = 30;
const SHOP_WINDOW_MS = 10 * 60 * 1000;
const MAX_LINES = 40;
const MAX_QUANTITY = 100;
const BUSY =
  'We are receiving a lot of orders right now. Please try again in a few minutes, or message us on WhatsApp or Telegram.';

/**
 * `paymentLabel`: set only by a route, never from the browser's input, for a method that rides on
 * another's payment: the Cash App choice is a Bitcoin payment, and the shop's alert should say so.
 */
export async function placeCheckoutOrder(
  input: CheckoutSubmitInput,
  options: { paymentLabel?: string } = {}
): Promise<CheckoutResult> {
  if (overLimit('checkout', ipFromHeaders(headers()) ?? 'unknown', PER_IP_MAX, PER_IP_WINDOW_MS)) {
    return { ok: false, error: BUSY };
  }

  // Strict email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!input.email || typeof input.email !== 'string' || input.email.length > 254 || !emailRegex.test(input.email)) {
    return { ok: false, error: 'Valid email required' };
  }

  if (
    !input.firstName ||
    !input.lastName ||
    typeof input.firstName !== 'string' ||
    typeof input.lastName !== 'string' ||
    input.firstName.length > 80 ||
    input.lastName.length > 80
  ) {
    return { ok: false, error: 'Name required' };
  }

  const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
  const line1 = text(input.shipping?.line1);
  const city = text(input.shipping?.city);
  if (!line1 || !city) {
    return { ok: false, error: 'Enter your street address and city.' };
  }
  if (
    line1.length > 200 ||
    city.length > 100 ||
    text(input.shipping?.line2).length > 200 ||
    text(input.shipping?.postcode).length > 20 ||
    text(input.country).length > 60 ||
    text(input.discountCode).length > 40
  ) {
    return { ok: false, error: 'One of the address fields is too long.' };
  }

  if (
    Array.isArray(input.cart) &&
    (input.cart.length > MAX_LINES ||
      input.cart.some(
        (line) =>
          typeof line?.productId !== 'string' ||
          !Number.isInteger(line.quantity) ||
          line.quantity < 1 ||
          line.quantity > MAX_QUANTITY
      ))
  ) {
    return { ok: false, error: 'Check the quantities in your cart.' };
  }

  /* The browser checked this already; a request posted straight to the server has not been. */
  const phoneCheck = checkPhone(input.phone);
  if (!phoneCheck.ok) {
    return { ok: false, error: phoneCheck.error };
  }
  const phone = phoneCheck.phone;

  if (!Array.isArray(input.cart) || input.cart.length === 0) {
    return { ok: false, error: 'Cart is empty' };
  }

  try {
    /* The caps that hold across server instances: one address, and the whole shop. */
    const now = Date.now();
    const [byEmail, shopWide] = await Promise.all([
      prisma.order.count({
        where: {
          contact: { email: input.email },
          createdAt: { gte: new Date(now - PER_EMAIL_WINDOW_MS) },
        },
      }),
      prisma.order.count({ where: { createdAt: { gte: new Date(now - SHOP_WINDOW_MS) } } }),
    ]);
    if (byEmail >= PER_EMAIL_MAX || shopWide >= SHOP_MAX) {
      console.warn(`[checkout] refused: ${byEmail} orders from this address in the last hour, ${shopWide} shop-wide in 10 minutes`);
      return { ok: false, error: BUSY };
    }

    /* Only a method the admin has listed at /admin/payments. */
    const method = input.paymentMethod
      ? await prisma.paymentMethod.findFirst({
          where: { key: input.paymentMethod, enabled: true },
          select: { key: true, label: true },
        })
      : null;
    if (!method) {
      return { ok: false, error: 'Choose a payment method.' };
    }

    /* Shipping is quoted here from the delivery zones, never taken from the browser. */
    const products = await prisma.product.findMany({
      where: { id: { in: input.cart.map((line) => line.productId) } },
      select: { id: true, price: true },
    });
    const priceOf = new Map(products.map((p) => [p.id, Number(p.price)]));
    const subtotal = input.cart.reduce(
      (sum, line) => sum + (priceOf.get(line.productId) ?? 0) * line.quantity,
      0
    );
    const quote = await quoteDelivery({ country: input.country, subtotal });
    const rate = quote.options.find((option) => option.name === input.shippingMethod);
    if (!rate) {
      return { ok: false, error: 'Choose a delivery option for your country.' };
    }

    /* Upsert contact - create if new, fetch if exists */
    const contact = await prisma.contact.upsert({
      where: { email: input.email },
      update: {
        name: `${input.firstName} ${input.lastName}`,
      },
      create: {
        email: input.email,
        name: `${input.firstName} ${input.lastName}`,
        phone,
        firstSource: 'checkout',
      },
      select: { id: true, phone: true },
    });

    /* Cash App is paid to the $Cashtag on the method's row; no tag means details by email, as before. */
    const cashApp = method.key === 'cashapp' ? await cashAppDetails() : null;

    /*
      The 60-minute countdown (lib/orders/payment-deadline.ts), a request to be quick, for
      crypto and for Cash App with a $Cashtag to pay to. Without a tag there is no payment page.
    */
    const dueAt =
      method.key === 'cashapp' && !cashApp ? null : paymentDeadlineFor(method.key, new Date());

    const result = await createOrder({
      contactId: contact.id,
      lines: input.cart,
      shipping: {
        name: `${input.firstName} ${input.lastName}`,
        line1,
        line2: text(input.shipping.line2) || null,
        city,
        postcode: text(input.shipping.postcode) || null,
        country: input.country,
        phone,
      },
      shippingCost: rate.price,
      shippingMethod: rate.name,
      discountCode: input.discountCode,
      /* The shopper was shown this code applied; never charge them more than that silently. */
      requireDiscount: Boolean(input.discountCode),
      /* Friday 5% is a storefront offer; createOrder decides it from the clock. */
      weeklyOffer: true,
      expectWeeklyOffer: input.fridayExpected === true,
      notes: formatCheckoutNote(method.key, input.cryptoAsset),
      payment: {
        label: options.paymentLabel || method.label || PAYMENT_METHOD_LABEL[method.key] || method.key,
        dueAt,
      },
    });

    if (!result.ok) {
      return result;
    }

    /*
      Give the contact this number only if it has none. A number staff typed in, or one from an
      earlier order, is left as it is: the order keeps its own copy (shipPhone) either way. The
      condition is in the WHERE, so a number saved in the meantime is not overwritten either.
    */
    if (!contact.phone?.trim()) {
      await prisma.contact
        .updateMany({
          where: { id: contact.id, OR: [{ phone: null }, { phone: '' }] },
          data: { phone },
        })
        .catch(() => {
          /* The order carries the number; a contact detail that did not save must not undo it. */
        });
    }

    /* The basket this browser saved (lib/basket) became an order: never remind about it. */
    await markBasketOrdered(cookies().get('mra_vid')?.value, result.reference).catch(() => {});

    return {
      ok: true,
      reference: result.reference,
      ...(cashApp
        ? {
            cashApp: {
              ...cashApp,
              token: proofToken(result.reference),
              total: result.total,
              dueAt: dueAt?.toISOString() ?? null,
            },
          }
        : {}),
    };
  } catch (error) {
    console.error('Checkout error:', error);
    return { ok: false, error: 'Failed to place order. Please try again.' };
  }
}
