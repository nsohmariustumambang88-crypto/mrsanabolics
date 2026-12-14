'use client';

import * as React from 'react';
import { Bitcoin, Lock, Info, Landmark, Smartphone } from 'lucide-react';
import { formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import { CashtagRow } from '@/components/checkout/cash-app-payment';
import { cashAppBuyAmount } from '@/lib/checkout/cashapp-bitcoin';

/*
  The payment methods the admin lists (crypto through NOWPayments, Cash App, bank transfer), as
  selectors. Nothing here pays: the checkout's "Proceed to payment" button creates the order for
  the method and coin chosen and opens its payment page, where the 60-minute countdown runs.
*/

/** `cashapp_bitcoin`: Bitcoin bought in Cash App, paid as a BTC order (lib/checkout/cashapp-bitcoin.ts). */
export type PaymentMethod = 'cashapp' | 'cashapp_bitcoin' | 'bank_transfer' | 'crypto';
export type CryptoAsset = 'BTC' | 'ETH';

/**
 * A method as administered at /admin/payments: which ones are listed, and the sentence each
 * shows at the point of entry, are database rows now rather than constants here.
 */
export type PaymentMethodOption = {
  key: string;
  label: string;
  notice: string;
  /** Cash App: the $Cashtag customers send to. */
  walletAddress?: string | null;
  /** Cash App: the name the account shows in the app. */
  accountName?: string | null;
};

const PRESENTATION: Record<string, { hint: string; icon: typeof Landmark }> = {
  cashapp: { hint: 'Send to our $Cashtag', icon: Landmark },
  cashapp_bitcoin: { hint: 'Buy Bitcoin in Cash App and send it', icon: Smartphone },
  bank_transfer: { hint: 'Bank transfer', icon: Landmark },
  crypto: { hint: 'Bitcoin or Ethereum', icon: Bitcoin },
};

const FALLBACK_PRESENTATION = { hint: 'Payment method', icon: Landmark };

const ASSETS: { id: CryptoAsset; label: string; network: string }[] = [
  { id: 'BTC', label: 'Bitcoin', network: 'Bitcoin network' },
  { id: 'ETH', label: 'Ethereum', network: 'ERC-20' },
];

export type CryptoPayResult = { ok: true; paymentUrl: string } | { ok: false; error: string };

export function PaymentMethods({
  total,
  method,
  onMethodChange,
  cryptoAsset,
  onCryptoAssetChange,
  methods,
}: {
  total: number;
  method: PaymentMethod;
  onMethodChange: (m: PaymentMethod) => void;
  cryptoAsset: CryptoAsset;
  onCryptoAssetChange: (a: CryptoAsset) => void;
  /** Enabled methods from the database, in administered order. */
  methods: PaymentMethodOption[];
}) {

  /* The notice for whichever method is showing, so each panel states its own position. */
  const current = methods.find((m) => m.key === method);
  const notice = current?.notice ?? '';

  return (
    <div>
      <fieldset>
        <legend className="font-display text-lg font-semibold tracking-[-0.025em]">
          How would you like to pay?
        </legend>

        {/* As many columns as there are methods, so no empty rule-coloured cell closes the row. */}
        <div
          className={cn(
            'mt-5 grid grid-cols-1 gap-px border border-rule bg-rule',
            methods.length === 2 ? 'sm:grid-cols-2' : methods.length >= 3 ? 'sm:grid-cols-3' : ''
          )}
        >
          {methods.map((m) => {
            const { hint, icon: Icon } = PRESENTATION[m.key] ?? FALLBACK_PRESENTATION;
            const active = method === m.key;
            return (
              <label
                key={m.key}
                className={cn(
                  'flex cursor-pointer flex-col gap-2 bg-card p-4 transition-colors',
                  active ? 'bg-paper-sunk' : 'hover:bg-paper-sunk'
                )}
              >
                <span className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="payment-method"
                    value={m.key}
                    checked={active}
                    onChange={() => onMethodChange(m.key as PaymentMethod)}
                    className="h-4 w-4 accent-pigment-indigo"
                  />
                  <Icon
                    className={cn('h-4 w-4', active ? 'text-pigment-indigo' : 'text-ink-faint')}
                    strokeWidth={1.75}
                  />
                  <span className="text-sm font-medium">{m.label}</span>
                </span>
                <span className="text-xs leading-relaxed text-ink-faint">{hint}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-6">
        {method === 'cashapp' && (
          <CashAppPanel
            notice={notice}
            total={total}
            tag={current?.walletAddress?.trim() || null}
            name={current?.accountName?.trim() || null}
          />
        )}
        {method === 'cashapp_bitcoin' && <CashAppBitcoinPanel total={total} notice={notice} />}
        {method === 'bank_transfer' && <BankTransferPanel notice={notice} />}
        {method === 'crypto' && (
          <CryptoPanel
            total={total}
            notice={notice}
            asset={cryptoAsset}
            onAssetChange={onCryptoAssetChange}
          />
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- bank transfer */

function BankTransferPanel({ notice }: { notice: string }) {
  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-ink-soft">
        Transfer funds directly from your bank account. Bank details will be provided via email.
      </p>

      <NotConnected>{notice}</NotConnected>
    </div>
  );
}

/* ---------------------------------------------------------------- cashapp */

/*
  The $Cashtag is shown here, before the order exists, so the customer knows where the money goes
  before committing. Paying waits for the next screen: that is where the order number for the
  note is, and the box for the screenshot (components/checkout/cash-app-payment.tsx).
*/
function CashAppPanel({
  notice,
  total,
  tag,
  name,
}: {
  notice: string;
  total: number;
  tag: string | null;
  name: string | null;
}) {
  if (!tag) {
    return (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-ink-soft">
          Send payment directly through Cash App. Payment details will be provided via email.
        </p>
        <NotConnected>{notice}</NotConnected>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="border border-rule bg-paper-sunk p-4">
        <p className="font-mono text-2xs uppercase tracking-[0.14em] text-ink-faint">
          Our Cash App
        </p>
        <CashtagRow tag={tag} />
        {name && (
          <p className="mt-2 text-xs leading-relaxed text-ink-soft">
            The account shows as <strong className="font-medium text-ink">{name}</strong> in Cash App.
          </p>
        )}
        <p className="mt-4 font-mono text-2xs uppercase tracking-[0.14em] text-ink-faint">
          Amount
        </p>
        <p className="mt-1 font-display text-2xl font-semibold tabular">{formatPrice(total)}</p>
      </div>

      <p className="text-sm leading-relaxed text-ink-soft">
        Press <strong className="font-medium text-ink">Proceed to payment</strong>. The next page
        gives you your order number for the Cash App note and a box for the screenshot of your
        payment.
      </p>

      <NotConnected>{notice}</NotConnected>
    </div>
  );
}

/* ------------------------------------------------------- cash app (bitcoin) */

/*
  The owner's request (14 December 2026): a short, exact path anyone can follow. Cash App sells
  and sends Bitcoin only, so this is always a BTC order; the steps after "Proceed to payment" are
  repeated on the payment page, next to the amount and address they need.
*/
function CashAppBitcoinPanel({ total, notice }: { total: number; notice: string }) {
  const buy = cashAppBuyAmount(total);
  return (
    <div className="space-y-4">
      <div className="border border-rule bg-paper-sunk p-4">
        <p className="font-mono text-2xs uppercase tracking-[0.14em] text-ink-faint">
          Total amount
        </p>
        <p className="mt-1 font-display text-2xl font-semibold tabular">{formatPrice(total)}</p>
        <p className="mt-1 text-xs leading-relaxed text-ink-soft">Paid in Bitcoin from your Cash App.</p>
      </div>

      <div>
        <p className="text-sm font-medium text-ink">Pay with Cash App in 4 steps</p>
        <ol className="mt-3 space-y-3 text-sm leading-relaxed text-ink-soft">
          <Step n={1}>
            <strong className="font-medium text-ink">Buy Bitcoin.</strong> In Cash App, tap the
            Money tab, then <strong className="font-medium text-ink">Bitcoin</strong>, then{' '}
            <strong className="font-medium text-ink">Buy</strong>. Buy{' '}
            <strong className="font-medium text-ink tabular">{formatPrice(buy)}</strong>: your total
            plus a little for Cash App&rsquo;s fees. Anything left over stays in your Cash App. The
            first time, Cash App asks you to verify your identity.
          </Step>
          <Step n={2}>
            <strong className="font-medium text-ink">Press Proceed to payment</strong> below. The
            next page shows the exact Bitcoin amount and our Bitcoin address.
          </Step>
          <Step n={3}>
            <strong className="font-medium text-ink">Send it.</strong> In Cash App, open Bitcoin and
            tap <strong className="font-medium text-ink">Send</strong> (it may say Withdraw). Tap{' '}
            <strong className="font-medium text-ink">USD</strong> to switch to BTC, enter the exact
            BTC amount, and paste our address when it asks for one.
          </Step>
          <Step n={4}>
            <strong className="font-medium text-ink">Choose Priority and confirm.</strong> It arrives
            in about 10 minutes for a small fee. Your order is confirmed automatically when it
            arrives.
          </Step>
        </ol>
      </div>

      <NotConnected>{notice}</NotConnected>
    </div>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden="true"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-pigment-indigo font-mono text-xs text-primary-foreground"
      >
        {n}
      </span>
      <span>
        <span className="sr-only">Step {n}: </span>
        {children}
      </span>
    </li>
  );
}

/* ----------------------------------------------------------------- crypto */

function CryptoPanel({
  total,
  notice,
  asset,
  onAssetChange,
}: {
  total: number;
  notice: string;
  asset: CryptoAsset;
  onAssetChange: (a: CryptoAsset) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="border border-rule bg-paper-sunk p-4">
        <p className="font-mono text-2xs uppercase tracking-[0.14em] text-ink-faint">
          Total amount
        </p>
        <p className="mt-1 font-display text-2xl font-semibold tabular">{formatPrice(total)}</p>

        <fieldset className="mt-6">
          <legend className="text-sm font-medium text-ink">Pay with</legend>
          <div className="mt-3 grid grid-cols-1 gap-px border border-rule bg-rule sm:grid-cols-2">
            {ASSETS.map((a) => {
              const active = asset === a.id;
              return (
                <label
                  key={a.id}
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 bg-card p-3.5 transition-colors',
                    active ? 'bg-paper-sunk' : 'hover:bg-paper-sunk'
                  )}
                >
                  <input
                    type="radio"
                    name="crypto-asset"
                    value={a.id}
                    checked={active}
                    onChange={() => onAssetChange(a.id)}
                    className="h-4 w-4 accent-pigment-indigo"
                  />
                  <span className="text-sm font-medium">
                    {a.label} ({a.id})
                  </span>
                  <span className="ml-auto text-xs text-ink-faint">{a.network}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </div>

      <p className="text-sm leading-relaxed text-ink-soft">
        Press <strong className="font-medium text-ink">Proceed to payment</strong>. The next page
        shows the exact {asset} amount and the address to send it to.
      </p>

      <NotConnected>{notice}</NotConnected>
    </div>
  );
}

/* ------------------------------------------------------------------ parts */

function NotConnected({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2.5 border border-warning/40 bg-warning/5 p-3 text-xs leading-relaxed text-ink-soft">
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" strokeWidth={1.75} />
      <span>{children}</span>
    </p>
  );
}

function Field({
  id,
  label,
  placeholder,
  autoComplete,
}: {
  id: string;
  label: string;
  placeholder?: string;
  autoComplete?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={id}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="mt-2 w-full border-b border-rule-strong bg-transparent py-2.5 text-sm outline-none focus:border-pigment-indigo"
      />
    </div>
  );
}

export function PaymentLockNote() {
  return (
    <p className="flex items-center gap-2 pt-2 text-xs text-ink-faint">
      <Lock className="h-3.5 w-3.5" strokeWidth={1.6} />
      Nothing entered here is transmitted anywhere.
    </p>
  );
}
