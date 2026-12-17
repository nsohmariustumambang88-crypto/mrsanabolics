import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { PaymentConfirmationClient } from '@/components/checkout/payment-confirmation-client';
import { PaymentHelp } from '@/components/checkout/payment-help';
import { CashAppPayment } from '@/components/checkout/cash-app-payment';
import { ChatwootWidget } from '@/components/chat/chatwoot-widget';
import { cashAppDetails, proofTokenMatches } from '@/lib/checkout/cashapp';
import { CASHAPP_BITCOIN_EVENT } from '@/lib/checkout/cashapp-bitcoin';
import {
  PAYMENT_METHOD_LABEL,
  parseCryptoNote,
  paymentMethodFromNotes,
} from '@/lib/checkout/order-notes';
import {
  CRYPTO_DETECTED_EVENT,
  PAYMENT_DEADLINE_EVENT_PREFIX,
  UNPAID_CANCEL_EVENT,
  deadlineFromEvents,
  legacyCryptoDueAt,
} from '@/lib/orders/payment-deadline';

export const dynamic = 'force-dynamic';

/** The live chat's "Need help paying?" card waits this long on the payment page. */
const PAYMENT_TEASER_MS = 120_000;

export const metadata = {
  title: 'Payment Confirmation | MrsAnabolics',
  description: 'Complete your payment',
};

async function getOrderDetails(orderReference: string) {
  /* Only what the page shows. The contact's name, email and address never reach the browser. */
  return prisma.order.findUnique({
    where: { reference: orderReference },
    select: {
      status: true,
      total: true,
      notes: true,
      createdAt: true,
      /* The payment deadline, and whether it ran out or the coins are on their way. */
      events: {
        where: {
          OR: [
            { summary: { startsWith: PAYMENT_DEADLINE_EVENT_PREFIX } },
            { summary: UNPAID_CANCEL_EVENT },
            { summary: CRYPTO_DETECTED_EVENT },
            /* Paid as Bitcoin from Cash App: the page shows Cash App's own steps. */
            { summary: CASHAPP_BITCOIN_EVENT },
          ],
        },
        select: { summary: true, detail: true },
      },
      _count: { select: { paymentProofs: true } },
    },
  });
}

export default async function PaymentConfirmationPage({
  searchParams,
}: {
  /** `t` is the Cash App screenshot token, from the checkout or the "Order Received" email. */
  searchParams: { order?: string; t?: string };
}) {
  const orderReference = searchParams.order;
  if (!orderReference) notFound();

  const order = await getOrderDetails(orderReference);
  if (!order) notFound();
  const dueAt = deadlineFromEvents(order.events);
  const timedOut =
    order.status === 'CANCELLED' && order.events.some((e) => e.summary === UNPAID_CANCEL_EVENT);

  const total = Number(order.total);
  const crypto = parseCryptoNote(order.notes);

  /*
    The live chat button (outside the storefront layout, so mounted here). Its "Need help paying?"
    card shows after two minutes, and only while the order is unpaid with no payment on its way.
  */
  const unpaid =
    order.status === 'NEW' && !order.events.some((e) => e.summary === CRYPTO_DETECTED_EVENT);
  const chat = <ChatwootWidget teaser={unpaid} teaserDelayMs={PAYMENT_TEASER_MS} />;

  if (!crypto) {
    /*
      Not a crypto order with an invoice: bank transfer, Cash App, or a crypto order whose
      invoice was never created. Say what happens next instead of "Payment Error".
    */
    const method = paymentMethodFromNotes(order.notes);
    const label = method ? PAYMENT_METHOD_LABEL[method] ?? method : null;
    const manual = method === 'bank_transfer' || method === 'cashapp';
    const cancelled = order.status === 'CANCELLED';

    /*
      Cash App with a $Cashtag on file: the tag, the amount, the countdown and, with a valid
      token, the screenshot upload. An order cancelled for time (only while that rule briefly
      existed, 19 November 2026) keeps the upload box, so somebody who did pay can still send the
      screenshot. Once confirmed, say so instead.
    */
    const cashApp =
      method === 'cashapp' && (!cancelled || timedOut) ? await cashAppDetails() : null;
    if (cashApp) {
      const confirmed = ['CONFIRMED', 'SHIPPED', 'DELIVERED'].includes(order.status);
      return (
        <main className="min-h-screen bg-paper px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-xl space-y-8">
            <div>
              <h1 className="font-display text-3xl font-semibold tracking-[-0.03em] text-ink">
                {confirmed ? 'Payment received' : timedOut ? 'The time to pay has run out' : 'Pay with Cash App'}
              </h1>
              <p className="mt-2 text-sm text-ink-soft">
                Order <span className="font-mono">{orderReference}</span> · ${total.toFixed(2)}
              </p>
            </div>
            {confirmed ? (
              <p className="text-sm leading-relaxed text-ink-soft">
                Your payment is confirmed and so is your order: the confirmation is in your email.
                We&rsquo;ll email you the tracking number when it ships.{' '}
                <Link
                  href={`/track-order?order=${encodeURIComponent(orderReference)}`}
                  className="font-semibold text-pigment-indigo underline underline-offset-4"
                >
                  Track this order
                </Link>
              </p>
            ) : (
              <CashAppPayment
                reference={orderReference}
                token={
                  proofTokenMatches(orderReference, searchParams.t) ? searchParams.t ?? null : null
                }
                total={total}
                tag={cashApp.tag}
                name={cashApp.name}
                initialCount={order._count.paymentProofs}
                dueAt={dueAt?.toISOString() ?? null}
              />
            )}
            <PaymentHelp reference={orderReference} intro="Questions about paying? Contact us:" />
          </div>
          {chat}
        </main>
      );
    }

    return (
      <OrderNotice
        chat={chat}
        reference={orderReference}
        total={total}
        heading={cancelled ? 'This order was cancelled' : 'Your order is saved'}
        body={
          cancelled
            ? 'If you think this is a mistake, or you have already paid, contact us with your order number.'
            : manual
              ? `You chose to pay by ${label}. We'll email you the payment details at the address you gave at checkout. Your order is sent once your payment arrives.`
              : method === 'crypto'
                ? "We couldn't create the crypto payment address for this order. Nothing has been charged. Contact us and we'll send you an address to pay to."
                : "Contact us and we'll tell you how to pay for this order."
        }
        help={
          manual && !cancelled
            ? "Haven't had the payment details within a few hours? Contact us:"
            : 'Contact us:'
        }
      />
    );
  }

  return (
    <Suspense fallback={null}>
      <PaymentConfirmationClient
        paymentId={crypto.paymentId}
        orderReference={orderReference}
        orderStatus={order.status}
        orderTotal={total}
        cryptoType={crypto.asset}
        initialDetails={
          crypto.payAmount && crypto.payAddress
            ? {
                pay_amount: Number(crypto.payAmount),
                pay_currency: crypto.asset.toLowerCase(),
                pay_address: crypto.payAddress,
              }
            : null
        }
        dueAt={(dueAt ?? legacyCryptoDueAt(order.createdAt)).toISOString()}
        softDeadline={Boolean(dueAt)}
        paymentDetected={order.events.some((e) => e.summary === CRYPTO_DETECTED_EVENT)}
        viaCashApp={order.events.some((e) => e.summary === CASHAPP_BITCOIN_EVENT)}
      />
      {chat}
    </Suspense>
  );
}

function OrderNotice({
  chat,
  reference,
  total,
  heading,
  body,
  help,
}: {
  chat: React.ReactNode;
  reference: string;
  total: number;
  heading: string;
  body: string;
  help: string;
}) {
  return (
    <main className="min-h-screen bg-paper px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl space-y-8">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-[-0.03em] text-ink">{heading}</h1>
          <p className="mt-2 text-sm text-ink-soft">
            Order <span className="font-mono">{reference}</span> · ${total.toFixed(2)}
          </p>
        </div>
        <p className="text-sm leading-relaxed text-ink-soft">{body}</p>
        <PaymentHelp reference={reference} intro={help} />
      </div>
      {chat}
    </main>
  );
}
