'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Check,
  ArrowLeft,
  ArrowRight,
  Lock,
  Info,
  ShoppingBag,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useStore } from '@/components/providers/store-provider';
import { useCountry } from '@/components/providers/country-provider';
import { BullMark } from '@/components/brand/bull-mark';
import Image from 'next/image';

import { formatPrice } from '@/lib/format';
import {
  PaymentMethods,
  type CryptoAsset,
  type CryptoPayResult,
  type PaymentMethod,
} from '@/components/checkout/payment-methods';
import { useSubscribe } from '@/components/marketing/use-subscribe';
import {
  useDeliveryQuote,
  useDiscountCode,
} from '@/components/checkout/use-checkout-quotes';
import { CONSENT } from '@/lib/marketing/consent';
import { cn } from '@/lib/utils';
import type { AdvertisedDiscount, CartItem } from '@/lib/types';
import { MINIMUM_ORDER } from '@/lib/orders/minimum';
import { FRIDAY_LINE, FRIDAY_NAME, orderMoney, pickBestDiscount, quoteFriday } from '@/lib/offers/friday';
import { useWeeklyOffer } from '@/components/offers/use-weekly-offer';
import { checkPhone, PHONE_PLACEHOLDER } from '@/lib/checkout/phone';
import { submitCheckout, type CheckoutSubmitInput } from '@/app/checkout/checkout-actions';
import { WhatsAppButton } from '@/components/checkout/payment-help';
import { readCheckoutDraft, writeCheckoutDraft } from '@/lib/checkout/draft';
import { countryCode, normalizeCountryInput } from '@/lib/checkout/country-input';

/*
  The lift: one contact, and the sheet is committed. The wizard mirrors that — each step is a
  decision you can walk back until the final contact, which cannot be undone.

  Payment is not connected on this build. The confirmation step says so rather than staging a
  fake transaction.
*/

const STEPS = ['Shipping', 'Review', 'Payment', 'Done'] as const;
/* Shown only until a country is chosen; then the zone's own rate replaces it. Set to the US
   standard rate (the usual case) so the first total shown is the likeliest real one. */
const FREE_SHIPPING_AT = 150;
const SHIPPING_FLAT = 9;

export type CheckoutPaymentMethod = {
  key: string;
  label: string;
  notice: string;
  /** Cash App: the $Cashtag and the name on the account. */
  walletAddress?: string | null;
  accountName?: string | null;
};

export function CheckoutFlow({
  paymentMethods,
  promo = null,
}: {
  /** Enabled methods, in order, read from the database by the server page above. */
  paymentMethods: CheckoutPaymentMethod[];
  /** The live promotion, if any (`advertisedDiscount`). Shows the one-tick checkbox. */
  promo?: AdvertisedDiscount | null;
}) {
  const { cart, cartSubtotal, clearCart, cartCount } = useStore();

  const [step, setStep] = React.useState(0);
  const [placed, setPlaced] = React.useState(false);
  const [orderReference, setOrderReference] = React.useState('');
  /* The label of the method paid by hand (bank transfer, Cash App) the order was placed with. */
  const [placedMethodLabel, setPlacedMethodLabel] = React.useState('');
  /* Pre-select whichever method the admin lists first. */
  const [method, setMethod] = React.useState<PaymentMethod>(
    () => (paymentMethods[0]?.key as PaymentMethod | undefined) ?? 'crypto'
  );
  /* Crypto: which coin. Chosen like the method, paid only once "Proceed to payment" is pressed. */
  const [cryptoAsset, setCryptoAsset] = React.useState<CryptoAsset>('BTC');
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState('');
  /* The order summary on phones (below lg) starts closed; from lg it is always open. */
  const [summaryOpen, setSummaryOpen] = React.useState(false);

  /*
    Form state. No apartment line and no postal code since November 2026, at the owner's
    decision: one address line (the browser's `street-address`, which carries an apartment
    number with it) and the city. The order columns stay; new orders leave them empty.
  */
  const [firstName, setFirstName] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [shippingAddr, setShippingAddr] = React.useState('');
  const [shippingCity, setShippingCity] = React.useState('');

  /*
    The delivery phone. Required, checked with the same rule the server applies (lib/checkout/
    phone). The error waits until the field is left or Continue is pressed, so nobody is told
    their number is wrong while they are still typing it.
  */
  const [phone, setPhone] = React.useState('');
  const [phoneTouched, setPhoneTouched] = React.useState(false);
  const phoneRef = React.useRef<HTMLInputElement>(null);
  const phoneCheck = checkPhone(phone);
  const phoneError = phoneTouched && !phoneCheck.ok ? phoneCheck.error : '';

  /*
    Abandoned-cart capture.

    The address is asked for at the shipping step because an order needs one anyway, and the
    marketing consent sits beside it as a separate, unticked box — bundling the two would make
    the consent invalid, since it would not be freely given. The basket value travels with the
    sign-up so a recovery email can name what was left behind.
  */
  const marketing = useSubscribe('checkout_offer', cartSubtotal);

  /*
    Delivery and discounts are administered, not hard-coded.

    Both are quoted by the server against the live tables — /api/delivery/quote for the rates a
    zone offers this basket, /api/discount/validate for a code. Neither is computed in the
    browser, because a price the client works out for itself is a price a client can change.
    What is held here is only what the person chose.
  */
  const [country, setCountry] = React.useState('');
  /* Quoted only for a two-letter code: a country name still being typed is not a country yet. */
  const quoteCountry = countryCode(country);
  const delivery = useDeliveryQuote(quoteCountry, cartSubtotal);
  /*
    The delivery option the shopper chose, by name, so a restored draft can choose it again once
    the options for their country arrive. Empty means "whichever is offered first".
  */
  const [rateName, setRateName] = React.useState('');

  /*
    Where they left this form last time (lib/checkout/draft.ts). Read once, on mount, and BEFORE
    the header-country effect below, so a saved country is not replaced by the selector's guess.
    `draftReady` is the same gate the cart uses in store-provider: nothing is written until the
    saved draft has been read, so the empty first render can never overwrite it.
  */
  const [draftReady, setDraftReady] = React.useState(false);
  const { setEmail: setMarketingEmail } = marketing;
  React.useEffect(() => {
    if (draftReady) return;
    const draft = readCheckoutDraft();
    if (draft) {
      if (draft.email) setMarketingEmail(draft.email);
      if (draft.firstName) setFirstName(draft.firstName);
      if (draft.lastName) setLastName(draft.lastName);
      if (draft.address) setShippingAddr(draft.address);
      if (draft.city) setShippingCity(draft.city);
      if (draft.phone) setPhone(draft.phone);
      if (draft.country) setCountry(normalizeCountryInput(draft.country));
      if (draft.shippingMethod) setRateName(draft.shippingMethod);
      /* Only a method the admin still lists. */
      if (draft.paymentMethod && paymentMethods.some((m) => m.key === draft.paymentMethod)) {
        setMethod(draft.paymentMethod as PaymentMethod);
      }
    }
    setDraftReady(true);
  }, [draftReady, setMarketingEmail, paymentMethods]);

  /*
    Start from the country picked in the header, once it is known, unless the field already has
    something in it. Only a starting value: the field stays editable, and the server still quotes
    delivery from whatever is in it. "Other" names no country, so it fills nothing.
  */
  const { country: selectedCountry } = useCountry();
  React.useEffect(() => {
    if (selectedCountry && selectedCountry !== 'OTHER') {
      setCountry((current) => current || selectedCountry);
    }
  }, [selectedCountry]);

  /*
    Save this basket once per visit to the checkout (lib/basket), for basket reminders: the
    owner's decision of 27 November 2026. It is the only time the cart reaches the server; the
    per-change copy in the store provider stays off (24 November 2026, Vercel's free allowance).
    Saving is not consent: a reminder goes only to a SUBSCRIBED person. Fire and forget.
  */
  const checkoutNoted = React.useRef(false);
  React.useEffect(() => {
    if (checkoutNoted.current || cart.length === 0) return;
    checkoutNoted.current = true;
    fetch('/api/basket', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        checkout: true,
      }),
      keepalive: true,
    }).catch(() => {});
  }, [cart]);

  /* Re-select the delivery option they chose, by name, whenever the options are (re)quoted. */
  const { options: rateOptions, selectedId: selectedRateId, select: selectRate } = delivery;
  React.useEffect(() => {
    if (!rateName) return;
    const match = rateOptions.find((option) => option.name === rateName);
    if (match && match.rateId !== selectedRateId) selectRate(match.rateId);
  }, [rateName, rateOptions, selectedRateId, selectRate]);

  /*
    Save the form as it changes. Contact, address and the two choices only: no prices, no totals,
    no discount code, and never the marketing checkbox, which must be ticked afresh each time.
  */
  React.useEffect(() => {
    if (!draftReady) return;
    writeCheckoutDraft({
      email: marketing.email,
      firstName,
      lastName,
      address: shippingAddr,
      city: shippingCity,
      phone,
      country,
      shippingMethod: rateName,
      paymentMethod: method,
    });
  }, [
    draftReady,
    marketing.email,
    firstName,
    lastName,
    shippingAddr,
    shippingCity,
    phone,
    country,
    rateName,
    method,
  ]);

  const chosenRate =
    delivery.options.find((o) => o.rateId === delivery.selectedId) ?? delivery.options[0] ?? null;

  const shippingBase = chosenRate
    ? chosenRate.price
    : cartSubtotal >= FREE_SHIPPING_AT || cartSubtotal === 0
      ? 0
      : SHIPPING_FLAT;

  /* A code comes off products AND shipping, so the quote needs both. */
  const discount = useDiscountCode(cartSubtotal, shippingBase);

  /*
    Friday 5% and the one-discount rule. Whether the offer is running is the SERVER's answer
    (/api/offer: its clock and the kill switch), not this browser's clock, because the total here
    must be the total createOrder stores. The arithmetic is lib/offers/friday.ts, the same
    functions createOrder and /api/discount/validate run: 5% of the goods, only if goods − 5% +
    shipping still reaches the minimum, and only the larger of it and an accepted code.
  */
  const weekly = useWeeklyOffer({ gateOnClock: false });
  const friday = quoteFriday({ active: weekly.active, subtotal: cartSubtotal, shipping: shippingBase });
  const best = pickBestDiscount({
    code: discount.applied
      ? { code: discount.applied.code, amount: discount.applied.amount, freeShipping: discount.applied.freeShipping }
      : null,
    friday,
    shipping: shippingBase,
  });
  const figures = orderMoney({ subtotal: cartSubtotal, shipping: shippingBase, pick: best });

  /* A free-shipping code zeroes the carriage, not the goods. */
  const shipping = figures.shipping;
  const discountAmount = figures.discountTotal;

  /* The same sum createOrder writes: products + shipping − discount. */
  const total = figures.total;

  /*
    The promotion checkbox. Shown while the code is live (the end date is re-checked here, as
    the page may have been open a while). Ticked means "apply this code": it goes through the
    same server check as a typed code, so the total shown is the total charged.
  */
  const promoLive = Boolean(
    promo && (!promo.endsAt || new Date(promo.endsAt).getTime() > Date.now())
  );
  const [promoTicked, setPromoTicked] = React.useState(false);
  const togglePromo = (checked: boolean) => {
    if (!promo) return;
    setPromoTicked(checked);
    if (checked) void discount.apply(promo.code);
    else discount.clear();
  };
  /* Removing the code by hand, or applying a different one, unticks the box. */
  React.useEffect(() => {
    if (promoTicked && promo && !discount.checking && discount.code.toUpperCase() !== promo.code.toUpperCase()) {
      setPromoTicked(false);
    }
  }, [promoTicked, promo, discount.code, discount.checking]);

  const next = () => {
    /* The courier needs a number; do not move on without one that could be real. */
    if (step === 0 && !phoneCheck.ok) {
      setPhoneTouched(true);
      phoneRef.current?.focus();
      return;
    }
    /*
      Record the sign-up on the way out of the shipping step, not on the confirmation screen.
      Someone who abandons at payment is exactly the person a recovery email is for, and by
      then they have already left.
    */
    if (step === 0 && marketing.consent && !marketing.done) void marketing.submit();
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };
  const back = () => setStep((s) => Math.max(s - 1, 0));

  /* The same order details for every payment method; the server prices them itself. */
  const checkoutInput = (paymentMethod: string): CheckoutSubmitInput => ({
    email: marketing.email,
    firstName,
    lastName,
    phone,
    country: quoteCountry,
    cart: cart.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    })),
    shipping: {
      line1: shippingAddr,
      city: shippingCity,
    },
    shippingMethod: chosenRate?.name,
    /* Only a code the server accepted for this basket AND that beats Friday 5%; a half-typed
       one, or one Friday 5% beat, is not sent. One discount per order. */
    discountCode: best.kind === 'code' ? discount.applied?.code : undefined,
    /* Not an amount: it lets the server refuse rather than charge more than was shown. */
    fridayExpected: best.kind === 'friday',
    paymentMethod,
  });

  /* `viaCashApp`: the Cash App choice, which is a Bitcoin payment with Cash App's steps beside it. */
  const payWithCrypto = async (asset: CryptoAsset, viaCashApp = false): Promise<CryptoPayResult> => {
    try {
      const response = await fetch('/api/crypto/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...checkoutInput('crypto'),
          pay_currency: asset.toLowerCase(),
          ...(viaCashApp ? { via: 'cashapp' } : {}),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string; payment_url?: string };
      if (!response.ok || !data.payment_url) {
        return { ok: false, error: data.error ?? 'The payment could not be started. Please try again.' };
      }
      return { ok: true, paymentUrl: data.payment_url };
    } catch {
      return { ok: false, error: 'The payment could not be started. Check your connection and try again.' };
    }
  };

  /*
    "Proceed to payment": creates the order for the method chosen above and opens its payment
    page, where the 60-minute countdown runs (lib/orders/payment-deadline.ts). Crypto creates the
    NOWPayments address on the way; Cash App opens the page with the $Cashtag and the screenshot
    upload. Nothing is emailed to the customer until the payment is confirmed. Bank transfer, which
    has no payment page, still ends on the "Order placed" screen.
  */
  const place = async () => {
    setSubmitError('');
    setIsSubmitting(true);
    let leaving = false;

    try {
      /* Cash App sells and sends Bitcoin only, so its choice is always a BTC payment. */
      if (method === 'crypto' || method === 'cashapp_bitcoin') {
        const viaCashApp = method === 'cashapp_bitcoin';
        const paid = await payWithCrypto(viaCashApp ? 'BTC' : cryptoAsset, viaCashApp);
        if (paid.ok) {
          leaving = true;
          window.location.assign(paid.paymentUrl);
        } else {
          setSubmitError(paid.error);
          /* The server may have refused because Friday 5% ended: ask it again. */
          weekly.refresh();
        }
        return;
      }

      const result = await submitCheckout(checkoutInput(method));

      if (result.ok && result.cashApp) {
        leaving = true;
        clearCart();
        window.location.assign(
          `/checkout/payment-confirmation?order=${encodeURIComponent(result.reference)}&t=${encodeURIComponent(result.cashApp.token)}`
        );
        return;
      }

      if (result.ok) {
        setOrderReference(result.reference);
        setPlacedMethodLabel(paymentMethods.find((m) => m.key === method)?.label ?? '');
        setPlaced(true);
        clearCart();
        setStep(STEPS.length - 1);
      } else {
        setSubmitError(result.error);
        weekly.refresh();
      }
    } catch (error) {
      setSubmitError('Failed to place order. Please try again.');
      console.error('Checkout error:', error);
    } finally {
      /* Leaving for the payment page: keep the button busy so it cannot be pressed twice. */
      if (!leaving) setIsSubmitting(false);
    }
  };

  if (cart.length === 0 && !placed) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <ShoppingBag className="h-8 w-8 text-ink-faint" strokeWidth={1.25} />
        <h1 className="mt-5 font-display text-2xl font-semibold tracking-[-0.03em]">
          Nothing to check out
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          Your cart is empty. Add a compound and its specification will travel with it through
          checkout.
        </p>
        <Link
          href="/shop"
          className="mt-7 rounded-full bg-pigment-indigo px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-pigment-indigo-lift"
        >
          Browse the catalogue
        </Link>
      </div>
    );
  }

  if (placed) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
        <BullMark title="MrsAnabolics" className="w-32" />
        <h1 className="mt-8 font-display text-3xl font-semibold tracking-[-0.035em]">
          Order placed
        </h1>
        <div className="mt-6 rounded-lg border border-pigment-indigo bg-paper-sunk p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-faint">Order reference</p>
          <p className="font-mono text-xl font-semibold text-ink">{orderReference}</p>
        </div>
        {/* Only methods with no payment page land here (bank transfer, Cash App with no tag). */}
        <p className="measure-tight mt-6 text-sm leading-relaxed text-ink-soft">
          {placedMethodLabel
            ? `You chose to pay by ${placedMethodLabel}. We'll email the payment details to ${marketing.email}, and your order is sent once your payment arrives.`
            : `Your order summary is on its way to ${marketing.email}.`}
        </p>
        <p className="measure-tight mt-3 text-xs leading-relaxed text-ink-faint">
          Questions? Email{' '}
          <a
            href={`mailto:support@mrsanabolics.com?subject=${encodeURIComponent(`Order ${orderReference}`)}`}
            className="underline underline-offset-4 hover:text-pigment-indigo"
          >
            support@mrsanabolics.com
          </a>{' '}
          or message us on{' '}
          <a
            href="https://t.me/mrsanabolics"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-pigment-indigo"
          >
            Telegram
          </a>
          , quoting {orderReference}.
        </p>
        <WhatsAppButton message={`Hi, about my order ${orderReference}`} className="mt-5" />
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/shop"
            className="rounded-full bg-pigment-indigo px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-pigment-indigo-lift"
          >
            Keep browsing
          </Link>
          <Link
            href={`/track-order?order=${encodeURIComponent(orderReference)}`}
            className="rounded-full border border-rule-strong px-6 py-3 text-sm font-medium transition-colors hover:border-pigment-indigo"
          >
            Track this order
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <section className="border-b border-rule">
        <div className="mx-auto max-w-[86rem] px-4 py-8 sm:px-6 lg:px-10">
          <h1 className="font-display text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
            Checkout
          </h1>

          <ol className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-2">
            {STEPS.slice(0, 3).map((label, i) => (
              <li key={label} className="flex items-center gap-2">
                <span
                  className={cn(
                    'flex h-6 w-6 items-center justify-center rounded-full border font-mono text-2xs tabular transition-colors',
                    i < step
                      ? 'border-pigment-verdigris bg-pigment-verdigris text-primary-foreground'
                      : i === step
                        ? 'border-pigment-indigo bg-pigment-indigo text-primary-foreground'
                        : 'border-rule-strong text-ink-faint'
                  )}
                >
                  {i < step ? <Check className="h-3 w-3" strokeWidth={2.5} /> : i + 1}
                </span>
                <span
                  className={cn(
                    'text-sm',
                    i === step ? 'font-medium text-ink' : 'text-ink-faint'
                  )}
                >
                  {label}
                </span>
                {i < 3 && (
                  <span
                    className={cn(
                      'ml-1 hidden h-px w-8 sm:block',
                      i < step ? 'bg-pigment-verdigris' : 'bg-rule'
                    )}
                    aria-hidden="true"
                  />
                )}
              </li>
            ))}
          </ol>

          {/* On a phone the summary, and the minimum-order line in it, sit below the whole form.
              Say it here too, before anyone fills in an address for an order that cannot go. */}
          {cartCount > 0 && total < MINIMUM_ORDER && !summaryOpen && (
            <p className="mt-5 text-xs leading-relaxed text-pigment-madder lg:hidden">
              The minimum order is {formatPrice(MINIMUM_ORDER)}, including shipping and after any
              discount. Add {formatPrice(MINIMUM_ORDER - total)} more to place this order.
            </p>
          )}
        </div>
      </section>

      {/*
        The vertical padding belongs to the container, not the grid. A hairline grid draws its
        rules by letting its own background show through a 1px gap — so padding on the grid
        itself is 40px of bare rule colour banded across the top and bottom, which is what this
        page had. Same failure mode as a short final row, different cause.
      */}
      <div className="mx-auto max-w-[86rem] px-4 py-10 sm:px-6 lg:px-10">
        <div className="grid gap-px bg-rule lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-px">
          <div className="bg-card p-6 sm:p-8">
            {/*
              A real <form>, submitted by Continue (form="checkout-shipping" below) or by Enter.
              Browsers offer to save an address they saw submitted in a form, and fill it next
              time; loose inputs behind a click handler give them nothing to recognise.
              noValidate keeps the checks where they were: the phone here, the rest on the server.
            */}
            {step === 0 && (
              <form
                id="checkout-shipping"
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  next();
                }}
              >
              <Fieldset legend="Where it ships">
                <div>
                  <label htmlFor="checkout-email" className="block text-sm font-medium">
                    Email address
                  </label>
                  <input
                    id="checkout-email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={marketing.email}
                    onChange={(e) => marketing.setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="mt-2 w-full border-b border-rule-strong bg-transparent py-2.5 text-sm outline-none focus:border-pigment-indigo"
                  />
                  <p className="mt-1.5 text-xs text-ink-faint">
                    Where the order confirmation would go.
                  </p>

                  {/*
                    Separate and unticked. Consent bundled into a required field is not freely
                    given, and an address collected that way cannot lawfully be marketed to.
                    The reason to tick is stated up front; the code itself arrives with the
                    "Order Confirmed" email, so it cannot be used without subscribing. Kept to a
                    heading and one sentence at the owner's request.
                  */}
                  <div className="mt-4 border border-rule-strong bg-paper-sunk p-3.5">
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={marketing.consent}
                        onChange={(e) => marketing.setConsent(e.target.checked)}
                        className="mt-1 h-4 w-4 shrink-0 accent-pigment-indigo"
                      />
                      <span>
                        <span className="block text-sm font-medium text-ink">
                          Get up to 15% off your next order
                        </span>
                        <span className="mt-1 block text-xs leading-relaxed text-ink-soft">
                          {CONSENT.checkout_offer}
                        </span>
                      </span>
                    </label>
                  </div>

                  {marketing.error && (
                    <p role="alert" className="mt-2 text-xs text-destructive">
                      {marketing.error}
                    </p>
                  )}
                </div>

                <Row>
                  <Input
                    id="checkout-given-name"
                    name="given-name"
                    label="First name"
                    autoComplete="given-name"
                    value={firstName}
                    onChange={setFirstName}
                  />
                  <Input
                    id="checkout-family-name"
                    name="family-name"
                    label="Last name"
                    autoComplete="family-name"
                    value={lastName}
                    onChange={setLastName}
                  />
                </Row>
                {/* `street-address`, not `address-line1`: with no apartment field, a saved
                    address's second line (flat, suite) is filled into this one with it. */}
                <Input
                  id="checkout-street-address"
                  name="street-address"
                  label="Address"
                  placeholder="Street, number, apartment"
                  autoComplete="street-address"
                  value={shippingAddr}
                  onChange={setShippingAddr}
                />
                <Input
                  id="checkout-city"
                  name="city"
                  label="City"
                  autoComplete="address-level2"
                  value={shippingCity}
                  onChange={setShippingCity}
                />
                <div>
                  <label htmlFor="checkout-phone" className="block text-sm font-medium">
                    Phone number
                  </label>
                  <input
                    ref={phoneRef}
                    id="checkout-phone"
                    name="tel"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    aria-invalid={phoneError ? true : undefined}
                    aria-describedby={phoneError ? 'checkout-phone-hint checkout-phone-error' : 'checkout-phone-hint'}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    onBlur={() => {
                      if (phone.trim()) setPhoneTouched(true);
                    }}
                    placeholder={PHONE_PLACEHOLDER}
                    className={cn(
                      'mt-2 w-full border-b bg-transparent py-2.5 text-sm outline-none placeholder:text-ink-faint focus:border-pigment-indigo',
                      phoneError ? 'border-destructive' : 'border-rule-strong'
                    )}
                  />
                  <p id="checkout-phone-hint" className="mt-1.5 text-xs text-ink-faint">
                    For the courier, if they need to reach you about the delivery. Include the
                    country code.
                  </p>
                  {phoneError && (
                    <p id="checkout-phone-error" role="alert" className="mt-1.5 text-xs text-destructive">
                      {phoneError}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="checkout-country" className="block text-sm font-medium">
                    Country
                  </label>
                  {/*
                    No maxLength: autofill may put the country's NAME here, and a two-character
                    limit cut "United Kingdom" to "UN". A name becomes its code as it arrives
                    (lib/checkout/country-input.ts).
                  */}
                  <input
                    id="checkout-country"
                    name="country"
                    autoComplete="country"
                    autoCapitalize="characters"
                    spellCheck={false}
                    value={country}
                    onChange={(e) => setCountry(normalizeCountryInput(e.target.value))}
                    placeholder="Two-letter code, e.g. US"
                    className="mt-2 w-full border-b border-rule-strong bg-transparent py-2.5 text-sm uppercase outline-none focus:border-pigment-indigo"
                  />
                  <p className="mt-1.5 text-xs text-ink-faint">
                    {country.trim().length > 2 && !quoteCountry
                      ? 'Type the two-letter code (US, GB, CA, AU…) or the full country name.'
                      : 'The delivery options below are the ones set for that country.'}
                  </p>
                </div>

                {/*
                  Delivery options, quoted by the server for this country and this basket.
                  Nothing is shown until a country is given, because a rate without a
                  destination is a guess presented as a price.
                */}
                {quoteCountry && (
                  <fieldset>
                    <legend className="font-mono text-2xs uppercase tracking-[0.16em] text-ink-faint">
                      Delivery
                    </legend>

                    {delivery.loading && delivery.options.length === 0 && (
                      <p className="mt-3 text-sm text-ink-faint">Checking options…</p>
                    )}

                    {delivery.uncovered && !delivery.loading && (
                      <p className="mt-3 border border-rule bg-paper-sunk p-3.5 text-xs leading-relaxed text-ink-soft">
                        No delivery option is set up for that country yet. Send an enquiry and
                        somebody will tell you whether it can be shipped.
                      </p>
                    )}

                    {delivery.options.length > 0 && (
                      <div className="mt-3 grid gap-px border border-rule bg-rule">
                        {delivery.options.map((option) => {
                          const active = delivery.selectedId === option.rateId;
                          return (
                            <label
                              key={option.rateId}
                              className={cn(
                                'flex cursor-pointer items-center gap-3 bg-card p-3.5 transition-colors',
                                active ? 'bg-paper-sunk' : 'hover:bg-paper-sunk'
                              )}
                            >
                              <input
                                type="radio"
                                name="delivery-rate"
                                value={option.rateId}
                                checked={active}
                                onChange={() => {
                                  delivery.select(option.rateId);
                                  setRateName(option.name);
                                }}
                                className="h-4 w-4 shrink-0 accent-pigment-indigo"
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block text-sm font-medium">{option.name}</span>
                                {option.estimate && (
                                  <span className="block text-xs text-ink-faint">
                                    {option.estimate}
                                  </span>
                                )}
                              </span>
                              <span
                                className={cn(
                                  'shrink-0 text-sm tabular',
                                  option.free && 'text-pigment-verdigris'
                                )}
                              >
                                {option.free ? 'Free' : formatPrice(option.price)}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </fieldset>
                )}
              </Fieldset>
              </form>
            )}

            {step === 1 && (
              <div>
                <h2 className="font-display text-lg font-semibold tracking-[-0.025em]">
                  Check the order
                </h2>
                <LineItems items={cart} className="mt-5" />
              </div>
            )}

            {step === 2 && (
              <PaymentMethods
                total={total}
                method={method}
                onMethodChange={setMethod}
                cryptoAsset={cryptoAsset}
                onCryptoAssetChange={setCryptoAsset}
                methods={paymentMethods}
              />
            )}

            {submitError && (
              <div className="mb-6 flex gap-2.5 rounded-lg border border-destructive bg-paper-sunk p-3.5 text-left text-sm text-destructive">
                <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                {submitError}
              </div>
            )}

            <div className="mt-8 flex items-center justify-between gap-4 border-t border-rule pt-6">
              <button
                type="button"
                onClick={back}
                disabled={step === 0 || isSubmitting}
                className="inline-flex items-center gap-2 text-sm text-ink-soft transition-colors hover:text-ink disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
                Back
              </button>

              {step < 2 ? (
                /* On the shipping step this submits the address form above (see its note). */
                <button
                  type={step === 0 ? 'submit' : 'button'}
                  form={step === 0 ? 'checkout-shipping' : undefined}
                  onClick={step === 0 ? undefined : next}
                  disabled={isSubmitting}
                  className="group inline-flex items-center gap-2.5 rounded-full bg-pigment-indigo px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-pigment-indigo-lift disabled:opacity-60"
                >
                  Continue
                  <ArrowRight
                    className="h-4 w-4"
                    strokeWidth={1.75}
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={place}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2.5 rounded-full bg-pigment-indigo px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-pigment-indigo-lift disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                      Opening payment…
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" strokeWidth={1.75} />
                      Proceed to payment · {formatPrice(total)}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/*
            The summary. From lg it is the side column, always open. Below lg it comes FIRST and
            starts closed behind one bar that carries the total, the way most checkouts do on a
            phone: the total is in view without pushing the form a screen down, and one tap shows
            every line. It used to sit below the whole form and list no products at all.
            No animation; the chevron swaps.
          */}
          <aside aria-label="Order summary" className="order-first bg-card lg:order-none">
            <button
              type="button"
              onClick={() => setSummaryOpen((open) => !open)}
              aria-expanded={summaryOpen}
              aria-controls="order-summary-body"
              className="flex min-h-[3.5rem] w-full items-center justify-between gap-3 px-6 py-3 text-left text-sm sm:px-8 lg:hidden"
            >
              <span className="flex items-center gap-2 font-medium text-pigment-indigo">
                <ShoppingBag className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                {summaryOpen ? 'Hide order summary' : 'Show order summary'}
                {summaryOpen ? (
                  <ChevronUp className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                )}
              </span>
              <span className="font-display text-base font-semibold tabular">
                {formatPrice(total)}
              </span>
            </button>

            <div
              id="order-summary-body"
              className={cn(
                'px-6 pb-6 sm:px-8 sm:pb-8 lg:block lg:border-t-0 lg:p-8',
                summaryOpen ? 'block border-t border-rule pt-5' : 'hidden'
              )}
            >
            <h2 className="hidden font-mono text-2xs uppercase tracking-[0.16em] text-ink-faint lg:block">
              Order summary
            </h2>
            <p className="text-sm text-ink-soft tabular lg:mt-2">
              {cartCount} {cartCount === 1 ? 'item' : 'items'}
            </p>

            <LineItems items={cart} compact className="mt-4" />

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Subtotal</dt>
                <dd className="tabular">{formatPrice(cartSubtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">
                  Shipping
                  {chosenRate && (
                    <span className="ml-1.5 text-xs text-ink-faint">{chosenRate.name}</span>
                  )}
                </dt>
                <dd className={cn('tabular', shipping === 0 && 'text-pigment-verdigris')}>
                  {shipping === 0 ? 'Free' : formatPrice(shipping)}
                </dd>
              </div>
              {best.kind === 'friday' && discountAmount > 0 && (
                <div className="flex justify-between" data-friday-line="">
                  <dt className="text-ink-soft">{FRIDAY_LINE}</dt>
                  <dd className="tabular text-pigment-verdigris">−{formatPrice(discountAmount)}</dd>
                </div>
              )}
              {/* After shipping, because the code is struck on products and shipping together. */}
              {best.kind === 'code' && discountAmount > 0 && discount.applied && (
                <div className="flex justify-between">
                  <dt className="text-ink-soft">
                    Discount
                    <span className="ml-1.5 font-mono text-2xs uppercase tracking-[0.12em] text-ink-faint">
                      {discount.applied.code}
                    </span>
                  </dt>
                  <dd className="tabular text-pigment-verdigris">
                    −{formatPrice(discountAmount)}
                  </dd>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-rule pt-4">
                <dt className="font-medium">Total</dt>
                <dd className="font-display text-xl font-semibold tabular">
                  {formatPrice(total)}
                </dd>
              </div>
            </dl>

            {cartCount > 0 && total < MINIMUM_ORDER && (
              <p role="status" className="mt-3 text-xs leading-relaxed text-pigment-madder">
                The minimum order is {formatPrice(MINIMUM_ORDER)}, including shipping and after
                any discount. Add {formatPrice(MINIMUM_ORDER - total)} more to place this order.
              </p>
            )}

            {/*
              Friday 5% is running but this basket does not reach the minimum with it, so the order
              goes through at full price. Say how much more would get it. Not shown while a code
              that beats it is applied, nor while the order is under the minimum anyway.
            */}
            {cartCount > 0 &&
              friday.active &&
              !friday.qualifies &&
              friday.shortfall > 0 &&
              best.kind !== 'code' &&
              total >= MINIMUM_ORDER && (
                <p role="status" className="mt-3 text-xs leading-relaxed text-ink-soft" data-friday-shortfall="">
                  Add {formatPrice(friday.shortfall)} more in products to get {FRIDAY_LINE}. It
                  applies when your total after it, shipping included, is still{' '}
                  {formatPrice(MINIMUM_ORDER)} or more.
                </p>
              )}
            {best.kind === 'code' && friday.qualifies && (
              <p className="mt-3 text-xs leading-relaxed text-ink-soft">
                Your code saves more than {FRIDAY_NAME}, so the code is used. One discount per order.
              </p>
            )}

            {promo && promoLive && (
              <label className="mt-6 flex cursor-pointer items-start gap-3 border border-rule bg-paper-sunk px-3 py-3 text-sm">
                <input
                  type="checkbox"
                  checked={promoTicked}
                  onChange={(e) => togglePromo(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-pigment-indigo"
                />
                <span>
                  <span className="font-medium">
                    Apply {promo.headline.replace(/ off$/, '')} discount ({promo.code})
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-ink-soft">
                    {promo.includesShipping
                      ? 'Off your order total including shipping. '
                      : 'Off your products. '}
                    Your total after discount must be{' '}
                    {formatPrice(MINIMUM_ORDER)} or more.
                  </span>
                </span>
              </label>
            )}

            {/*
              The code is checked by the server, never in the browser. The message it returns
              is shown verbatim: it deliberately does not distinguish a code that never existed
              from one that has expired, so this box cannot be used to enumerate live codes.
            */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void discount.apply();
              }}
              className="mt-6 border-t border-rule pt-5"
            >
              <label
                htmlFor="discount-code"
                className="font-mono text-2xs uppercase tracking-[0.16em] text-ink-faint"
              >
                Discount code
              </label>

              {discount.applied ? (
                <p className="mt-2.5 flex items-center justify-between gap-3 border border-rule bg-paper-sunk px-3 py-2.5 text-sm">
                  <span className="font-medium tabular">{discount.applied.code}</span>
                  <button
                    type="button"
                    onClick={discount.clear}
                    className="text-xs text-ink-faint underline underline-offset-4 transition-colors hover:text-pigment-madder"
                  >
                    Remove
                  </button>
                </p>
              ) : (
                <div className="mt-2.5 flex gap-2">
                  <input
                    id="discount-code"
                    value={discount.code}
                    onChange={(e) => discount.setCode(e.target.value)}
                    placeholder="Enter a code"
                    className="min-w-0 flex-1 border-b border-rule-strong bg-transparent py-2 text-sm uppercase outline-none focus:border-pigment-indigo"
                  />
                  <button
                    type="submit"
                    disabled={discount.checking || !discount.code.trim()}
                    className="shrink-0 border border-rule-strong px-3 py-2 text-sm font-medium transition-colors hover:border-pigment-indigo disabled:opacity-40"
                  >
                    {discount.checking ? 'Checking…' : 'Apply'}
                  </button>
                </div>
              )}

              {discount.message && (
                <p role="status" className="mt-2 text-xs text-ink-soft">
                  {discount.message}
                </p>
              )}
            </form>

            <p className="mt-6 text-xs leading-relaxed text-ink-faint">
              Ships unmarked and tracked. The certificate of analysis for your batch comes with
              every order.
            </p>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}

/*
  The lines of the order, from the cart's own snapshot: picture, maker, name, quantity and line
  price. No catalogue lookup, so none is shipped to the browser. Used by the Review step and the
  order summary. The server prices every line again when the order is placed.
*/
function LineItems({
  items,
  compact = false,
  className,
}: {
  items: CartItem[];
  compact?: boolean;
  className?: string;
}) {
  return (
    <ul className={cn('border-t border-rule', className)}>
      {items.map((item) => (
        <li
          key={item.productId}
          data-summary-line=""
          className={cn('flex items-center border-b border-rule', compact ? 'gap-3 py-3' : 'gap-4 py-4')}
        >
          <span
            className={cn(
              'relative shrink-0 overflow-hidden border border-rule bg-paper-sunk',
              compact ? 'h-12 w-12' : 'h-14 w-14'
            )}
          >
            {item.image ? (
              <Image
                src={item.image}
                alt=""
                fill
                sizes={compact ? '48px' : '56px'}
                /* The summary starts closed on a phone, and a lazy image inside a hidden box is
                   not fetched until the box opens; on a slow line the picture then arrived a
                   moment after the tap. These are a few KB each, so fetch them up front. */
                loading={compact ? 'eager' : undefined}
                className="object-contain mix-blend-multiply dark:mix-blend-normal"
              />
            ) : null}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-mono text-2xs uppercase tracking-[0.14em] text-ink-faint">
              {item.brand}
            </span>
            <span className={cn('mt-0.5 block font-medium', compact ? 'text-xs leading-snug' : 'text-sm')}>
              {item.name}
            </span>
          </span>
          <span className="font-mono text-xs text-ink-faint tabular">
            <span className="sr-only">Quantity </span>×{item.quantity}
          </span>
          <span className="text-sm font-medium tabular">
            {formatPrice(item.price * item.quantity)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Fieldset({
  legend,
  children,
}: {
  legend: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset>
      <legend className="font-display text-lg font-semibold tracking-[-0.025em]">
        {legend}
      </legend>
      <div className="mt-5 space-y-5">{children}</div>
    </fieldset>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-5 sm:grid-cols-2">{children}</div>;
}

function Input({
  id,
  name,
  label,
  placeholder,
  autoComplete,
  required = true,
  value = '',
  onChange,
}: {
  id: string;
  /** The field's name for the browser's autofill; defaults to the id. */
  name?: string;
  label: string;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  value?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={name ?? id}
        type="text"
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        className="mt-2 w-full border-b border-rule-strong bg-transparent py-2.5 text-sm outline-none placeholder:text-ink-faint focus:border-pigment-indigo"
      />
    </div>
  );
}
