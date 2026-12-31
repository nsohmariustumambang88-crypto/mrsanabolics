'use client';

import * as React from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import type { AdvertisedDiscount } from '@/lib/types';
import { compactCountdown, countingDown, useCountdown } from './promo-pieces';

/*
  The promotion's strip above the header, on every storefront page, with the time left.

  Shown only while the promoted code is live and ends within the countdown window (14 days), and
  decided in the visitor's browser, so a page cached for a week never shows it after the sale.
  Until then, and after, it renders its children instead: the Friday 5% banner. The two never
  show together, because the checkout takes one discount per order and the bigger one wins, so
  announcing both would promise a stack that does not happen.

  Dismissing it hides it for the rest of the browser session (and the Friday banner stays hidden
  too: the visitor said no to offers on this visit).
*/

const DISMISS_PREFIX = 'mranabolics-promo-strip:';

export function PromoStrip({
  promo,
  title,
  children,
}: {
  promo: AdvertisedDiscount | null;
  title: string;
  children?: React.ReactNode;
}) {
  const left = useCountdown(promo?.endsAt);
  const [dismissed, setDismissed] = React.useState(false);
  const code = promo?.code ?? '';

  React.useEffect(() => {
    if (!code) return;
    try {
      setDismissed(sessionStorage.getItem(DISMISS_PREFIX + code) === 'dismissed');
    } catch {
      setDismissed(false);
    }
  }, [code]);

  if (!promo || !left || !countingDown(promo, left)) return <>{children}</>;
  if (dismissed) return null;

  return (
    <div className="relative border-b border-rule bg-field-indigo text-field-foreground" data-promo-strip="">
      <div className="mx-auto flex max-w-[86rem] flex-wrap items-center justify-center gap-x-3 gap-y-0.5 py-2 pl-4 pr-10 text-center text-xs leading-relaxed sm:px-10">
        <span className="font-semibold">
          {title ? `${title}: ` : ''}
          {promo.headline}
          {promo.sitewide && <span className="hidden sm:inline"> everything</span>}
        </span>
        <span>
          code <span className="font-mono font-bold tracking-[0.14em]">{promo.code}</span>
        </span>
        <span className="font-mono tabular" role="timer" aria-label={`Ends in ${compactCountdown(left)}`}>
          <span className="hidden sm:inline">ends in </span>
          {compactCountdown(left)}
        </span>
        <Link
          href="/shop"
          className="hidden underline sm:inline decoration-field-foreground/40 underline-offset-4 transition-colors hover:decoration-field-foreground"
        >
          Shop now
        </Link>
      </div>
      <button
        type="button"
        onClick={() => {
          setDismissed(true);
          try {
            sessionStorage.setItem(DISMISS_PREFIX + code, 'dismissed');
          } catch {
            /* Private mode: it stays dismissed for this page only. */
          }
        }}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-sm p-1 opacity-70 transition-opacity hover:opacity-100"
        aria-label="Hide this offer"
      >
        <X className="h-3.5 w-3.5" strokeWidth={2} />
      </button>
    </div>
  );
}
