'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Check, Hash, Info, Mail, X } from 'lucide-react';
import { AUTH_BUTTON, Field } from '@/components/account/auth-form';
import { PaymentHelp } from '@/components/checkout/payment-help';
import { formatPrice } from '@/lib/format';
import { readCheckoutDraft } from '@/lib/checkout/draft';
import { cn } from '@/lib/utils';
import {
  STEP_REACHED,
  TRACK_STEPS,
  TRACK_STEP_LABEL,
  normaliseReference,
  type TrackedOrder,
} from '@/lib/orders/track';

/*
  The "Track your order" form and the order it finds.

  Built after the tracking page of the owner's other store, in this store's own system: the sign-in
  page's filled fields and ink button (Field, AUTH_BUTTON), hairline rules, the indigo pigment for
  progress and verdigris once delivered, madder for a cancellation, mono for references, dates
  and money. No motion: the line is drawn in its final state.

  The order is fetched only when the button is pressed, never on load, and never polled. A
  visitor who wants a newer answer presses it again.
*/

const dateLabel = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : null;

function headline(order: TrackedOrder): { title: string; body: string } {
  const { status, payment } = order;
  if (status === 'CANCELLED') {
    return {
      title: 'This order was cancelled',
      body: 'Nothing more will happen with it. If you already paid, or think this is a mistake, message us with your order number.',
    };
  }
  if (status === 'DELIVERED') {
    return {
      title: 'Delivered',
      body: 'Your parcel has arrived. If anything is not as it should be, message us with your order number.',
    };
  }
  if (status === 'SHIPPED') {
    return {
      title: 'On its way',
      body: 'Your parcel is with the carrier. We send the tracking number by email; if you cannot find it, message us and we will send it again.',
    };
  }
  if (status === 'PACKED') {
    return { title: 'Packed', body: 'Your order is packed and goes to the carrier next. You will get an email when it ships.' };
  }
  if (status === 'CONFIRMED') {
    return {
      title: 'Payment confirmed',
      body: 'We have your payment and are preparing your order. You will get an email when it ships.',
    };
  }
  switch (payment.state) {
    case 'detected':
      return {
        title: 'Your payment is on its way',
        body: 'Your crypto payment has reached us and is waiting for the network to confirm it. There is nothing else to do: this page will show Payment confirmed once it completes.',
      };
    case 'screenshot':
      return {
        title: 'Checking your payment',
        body: 'We have your Cash App screenshot and are matching it to the payment. Your order is confirmed as soon as it is.',
      };
    case 'manual':
      return {
        title: 'Waiting for your payment',
        body: 'We email the payment details to the address you ordered with. Your order is sent once the payment arrives.',
      };
    default:
      return {
        title: 'Waiting for your payment',
        body: payment.payUrl
          ? 'We have your order but no payment yet. Your payment page shows the exact amount and where to send it.'
          : 'We have your order but no payment for it, and its payment address has expired. Message us and we will help you pay.',
      };
  }
}

export function TrackOrder() {
  const [reference, setReference] = React.useState('');
  const [email, setEmail] = React.useState('');
  /* Honeypot: hidden from people, filled by bots. */
  const [website, setWebsite] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [order, setOrder] = React.useState<TrackedOrder | null>(null);
  const resultHeading = React.useRef<HTMLHeadingElement>(null);

  /*
    ?order=MRA-… from a link fills the number. The email comes from the checkout's own saved
    details on this device (lib/checkout/draft.ts), so somebody who just ordered types nothing;
    this page stores nothing of its own.
  */
  React.useEffect(() => {
    const fromLink = new URLSearchParams(window.location.search).get('order');
    if (fromLink) setReference(normaliseReference(fromLink));
    const saved = readCheckoutDraft()?.email;
    if (saved) setEmail(saved);
  }, []);

  /*
    The answer gets focus, so a screen reader reads it. On a phone it sits under the form, out of
    sight, so the page jumps to it (instantly, not animated); beside the form on a desktop it is
    already in view and nothing moves.
  */
  React.useEffect(() => {
    const heading = resultHeading.current;
    if (!order || !heading) return;
    heading.focus({ preventScroll: true });
    const top = heading.getBoundingClientRect().top;
    if (top < 80 || top > window.innerHeight * 0.5) heading.scrollIntoView({ block: 'start' });
  }, [order]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ reference, email, website }),
      });
      const data = (await response.json().catch(() => ({}))) as { order?: TrackedOrder; error?: string };
      if (!response.ok || !data.order) {
        setOrder(null);
        setError(data.error ?? 'That did not work. Try again.');
      } else {
        setOrder(data.order);
        setReference(data.order.reference);
      }
    } catch {
      setError('We could not reach the server. Check your connection and try again.');
    }
    setBusy(false);
  }

  return (
    <>
      <section className="border-b border-rule">
        <div className="mx-auto max-w-[86rem] px-4 py-9 sm:px-6 sm:py-12 lg:px-10">
          <h1 className="font-display text-3xl font-semibold leading-[1.1] tracking-[-0.035em] sm:text-4xl">
            Track your order
          </h1>
          <p className="measure mt-2 text-sm leading-relaxed text-ink-soft sm:text-base">
            Where your order is, from payment to delivery. Enter the order number from your order email and the
            email address you ordered with.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-[86rem] gap-10 px-4 py-9 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16 lg:px-10">
        <div>
          <form onSubmit={submit} className="space-y-4">
            <Field
              id="track-reference"
              label="Order number"
              type="text"
              placeholder="MRA-XXXXXX"
              icon={Hash}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              autoComplete="off"
            />
            <Field
              id="track-email"
              label="Email"
              type="email"
              placeholder="you@domain.com"
              icon={Mail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />

            <div aria-hidden="true" className="pointer-events-none absolute left-[-9999px]">
              <label htmlFor="track-website">Website</label>
              <input
                id="track-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            <button type="submit" disabled={busy} className={cn(AUTH_BUTTON, 'mt-2')}>
              {busy ? 'Looking it up…' : order ? 'Check again' : 'Find my order'}
              {!busy && <ArrowRight className="size-4" strokeWidth={2} />}
            </button>
          </form>

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-lg border border-pigment-madder/40 bg-paper-sunk p-3.5 text-sm leading-relaxed text-pigment-madder"
            >
              {error}
            </p>
          )}

          <p className="mt-5 flex gap-2.5 rounded-lg bg-paper-sunk p-3.5 text-xs leading-relaxed text-ink-soft">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pigment-indigo" strokeWidth={1.75} aria-hidden="true" />
            <span>
              Your order number starts with MRA- and is in your order email and on your payment page. Signed in?{' '}
              <Link href="/account?tab=orders" prefetch={false} className="underline underline-offset-4 hover:text-ink">
                Your account
              </Link>{' '}
              lists every order.
            </span>
          </p>
        </div>

        <div>
          {order ? (
            <OrderView order={order} headingRef={resultHeading} />
          ) : (
            <StepsPreview />
          )}
        </div>
      </div>
    </>
  );
}

/* Before a lookup: the five stages an order goes through, so the page explains itself. */
function StepsPreview() {
  return (
    <div className="rounded-lg bg-paper-sunk p-6 sm:p-8">
      <h2 className="font-display text-xl font-semibold tracking-[-0.025em]">How an order moves</h2>
      <ol className="mt-5 space-y-4">
        {TRACK_STEPS.map((step, i) => (
          <li key={step} className="flex gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-rule-strong bg-paper font-mono text-2xs text-ink-soft tabular">
              {i + 1}
            </span>
            <div>
              <p className="text-sm font-semibold">{TRACK_STEP_LABEL[step]}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">{STEP_HINT[step]}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

const STEP_HINT: Record<(typeof TRACK_STEPS)[number], string> = {
  placed: 'You chose how to pay and we saved your order.',
  paid: 'Your payment has arrived and been matched to the order.',
  packed: 'Your order is packed in plain packaging.',
  shipped: 'With the carrier, tracked and insured. We email the tracking number.',
  delivered: 'The parcel has arrived.',
};

function OrderView({
  order,
  headingRef,
}: {
  order: TrackedOrder;
  headingRef: React.RefObject<HTMLHeadingElement>;
}) {
  const { title, body } = headline(order);
  const cancelled = order.status === 'CANCELLED';
  const reached = cancelled ? -1 : STEP_REACHED[order.status as Exclude<TrackedOrder['status'], 'CANCELLED'>];
  const delivered = order.status === 'DELIVERED';
  const pigment = delivered ? 'bg-pigment-verdigris' : 'bg-pigment-indigo';

  return (
    <div className="space-y-10">
      <div>
        <p className="font-mono text-xs text-ink-faint tabular">
          {order.reference} · Placed {dateLabel(order.dates.placed)}
        </p>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="mt-2 scroll-mt-32 font-display text-2xl font-semibold leading-[1.15] tracking-[-0.03em] outline-none sm:text-3xl"
        >
          {title}
        </h2>
        <p className="measure mt-2 text-sm leading-relaxed text-ink-soft sm:text-base">{body}</p>

        {order.payment.payUrl && (
          <Link
            href={order.payment.payUrl}
            prefetch={false}
            className="mt-5 inline-flex h-12 items-center gap-2 rounded-lg bg-ink px-6 text-sm font-bold text-paper transition-colors hover:bg-ink-soft"
          >
            {order.payment.state === 'waiting' ? 'Go to your payment page' : 'View your payment page'}
            <ArrowRight className="size-4" strokeWidth={2} />
          </Link>
        )}
      </div>

      {cancelled ? (
        <p className="flex items-center gap-2.5 rounded-lg border border-pigment-madder/40 bg-paper-sunk p-4 text-sm text-pigment-madder">
          <X className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          Cancelled{order.dates.cancelled ? ` on ${dateLabel(order.dates.cancelled)}` : ''}.
        </p>
      ) : (
        <ol aria-label="Order progress" className="sm:grid sm:grid-cols-5 sm:gap-2">
          {TRACK_STEPS.map((step, i) => {
            const done = i <= reached;
            const last = i === TRACK_STEPS.length - 1;
            const when = dateLabel(order.dates[step]);
            return (
              <li
                key={step}
                aria-current={i === reached ? 'step' : undefined}
                className="relative flex gap-3 pb-6 last:pb-0 sm:block sm:pb-0"
              >
                {!last && (
                  <span
                    aria-hidden="true"
                    className={cn('absolute bottom-0 left-[11px] top-6 w-px sm:hidden', i < reached ? pigment : 'bg-rule-strong')}
                  />
                )}
                <span aria-hidden="true" className={cn('hidden h-1 rounded-full sm:block', done ? pigment : 'bg-rule')} />
                <span
                  aria-hidden="true"
                  className={cn(
                    'relative flex size-6 shrink-0 items-center justify-center rounded-full sm:mt-3',
                    done ? cn(pigment, 'text-paper') : 'border border-rule-strong bg-paper'
                  )}
                >
                  {done && <Check className="size-3.5" strokeWidth={2.5} />}
                </span>
                <div className="sm:mt-2">
                  <p className={cn('text-sm font-semibold', done ? 'text-ink' : 'text-ink-faint')}>
                    {TRACK_STEP_LABEL[step]}
                    <span className="sr-only">{done ? ', done' : ', not yet'}</span>
                  </p>
                  {when && done && <p className="mt-0.5 font-mono text-2xs text-ink-faint tabular">{when}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_17rem]">
        <section aria-labelledby="track-items">
          <h3 id="track-items" className="font-display text-lg font-semibold tracking-[-0.02em]">
            In this order
          </h3>
          <ul className="mt-3 divide-y divide-rule border-y border-rule">
            {order.items.map((item, i) => (
              <li key={`${item.name}-${i}`} className="flex items-center gap-3 py-3">
                <span className="relative size-[4.5rem] shrink-0 overflow-hidden rounded bg-paper-sunk">
                  {item.image ? (
                    <Image
                      src={item.image}
                      alt=""
                      fill
                      sizes="72px"
                      className="object-contain mix-blend-multiply dark:mix-blend-normal"
                    />
                  ) : null}
                </span>
                <div className="min-w-0 flex-1">
                  {item.href ? (
                    <Link href={item.href} prefetch={false} className="line-clamp-2 text-sm font-semibold hover:underline">
                      {item.name}
                    </Link>
                  ) : (
                    <p className="line-clamp-2 text-sm font-semibold">{item.name}</p>
                  )}
                  <p className="mt-0.5 font-mono text-2xs text-ink-faint tabular">Qty {item.quantity}</p>
                </div>
                <span className="shrink-0 text-sm font-semibold tabular">{formatPrice(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
        </section>

        <aside className="space-y-6">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Subtotal</dt>
              <dd className="tabular">{formatPrice(order.subtotal)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between gap-4">
                <dt className="text-ink-soft">Discount</dt>
                <dd className="tabular">−{formatPrice(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Delivery{order.shippingMethod ? ` · ${order.shippingMethod}` : ''}</dt>
              <dd className="tabular">{order.shipping > 0 ? formatPrice(order.shipping) : 'Free'}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-rule pt-2 font-bold">
              <dt>Total</dt>
              <dd className="tabular">{formatPrice(order.total)}</dd>
            </div>
          </dl>

          <dl className="space-y-3 border-t border-rule pt-5 text-sm">
            {order.destination && (
              <div>
                <dt className="text-xs font-bold text-ink-soft">Delivering to</dt>
                <dd className="mt-0.5">{order.destination}</dd>
              </div>
            )}
            {order.payment.label && (
              <div>
                <dt className="text-xs font-bold text-ink-soft">Payment</dt>
                <dd className="mt-0.5">{order.payment.label}</dd>
              </div>
            )}
          </dl>
        </aside>
      </div>

      <PaymentHelp reference={order.reference} intro="Questions about this order? Message us and quote its number:" />
    </div>
  );
}
