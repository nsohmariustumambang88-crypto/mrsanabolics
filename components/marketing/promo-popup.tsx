'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { MarbleBath } from '@/components/ebru/marble-bath';
import type { AdvertisedDiscount } from '@/lib/types';
import type { PromoShot } from '@/lib/catalogue/promo-showcase';
import { claimPopupSlot } from './popup-slot';
import {
  CodeChip,
  CountdownBoxes,
  FESTIVE_PIGMENTS,
  PackShots,
  PromoFigure,
  countingDown,
  promoTerms,
  useCountdown,
} from './promo-pieces';

/*
  The promotion popup: the code named in the `hero_promo_code` setting, announced once a visit,
  under the name in `hero_promo_title` ("New Year sale").

  Rebuilt on 31 December 2026 at the owner's request, after a competitor's Christmas popup, in
  this shop's own style: a night sheet of marbling with three pack shots floated on it, the
  figure, a countdown to the code's real end, the code with a Copy button, and every condition
  the checkout enforces. It enters with one rise and its countdown digits roll; both stop under
  `prefers-reduced-motion`. It never opens in the same visit as the restock sign-up or the exit
  capture (see popup-slot.ts).

  WHAT DECIDES IT IS SHOWN. The storefront layout passes `advertisedDiscount()`, which is null
  unless the code is active, inside its dates and not used up, so a paused or finished code is
  never announced. The layout is cached for a week, so the end date is ALSO checked here against
  the visitor's clock: the popup disappears the moment the sale ends, not when the page is next
  rebuilt.

  Dismissing it is remembered per code for a day, so closing it is respected, and a later
  promotion with a different code is still shown.
*/

const DISMISS_PREFIX = 'mranabolics-promo-dismissed:';
const DISMISS_FOR_MS = 24 * 60 * 60 * 1000;
const DELAY_MS = 1500;

/* Never interrupt a purchase, an account action, or leaving the list. */
const SILENT_PATHS = ['/checkout', '/auth', '/account', '/unsubscribe'];

function dismissedRecently(code: string): boolean {
  try {
    const at = Number(window.localStorage.getItem(DISMISS_PREFIX + code));
    return Number.isFinite(at) && at > 0 && Date.now() - at < DISMISS_FOR_MS;
  } catch {
    return false;
  }
}

function rememberDismissal(code: string): void {
  try {
    window.localStorage.setItem(DISMISS_PREFIX + code, String(Date.now()));
  } catch {
    /* It may show once more on a later visit. */
  }
}

const SHOWN_KEY = 'mranabolics-promo-shown';

function shownThisVisit(): boolean {
  try {
    return window.sessionStorage.getItem(SHOWN_KEY) !== null;
  } catch {
    return false;
  }
}

function markShown(): void {
  try {
    window.sessionStorage.setItem(SHOWN_KEY, '1');
  } catch {
    /* It may show once more this visit. */
  }
}

function isLive(promo: AdvertisedDiscount): boolean {
  return !promo.endsAt || new Date(promo.endsAt).getTime() > Date.now();
}

export function PromoPopup({
  promo,
  title,
  shots,
}: {
  promo: AdvertisedDiscount | null;
  /** The promotion's name from the `hero_promo_title` setting; empty for none. */
  title: string;
  shots: PromoShot[];
}) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const left = useCountdown(open ? promo?.endsAt : null);

  const silent = SILENT_PATHS.some((p) => pathname.startsWith(p));
  const code = promo?.code ?? '';

  React.useEffect(() => {
    if (!promo || silent || !isLive(promo) || dismissedRecently(promo.code)) return;
    /* Once a visit. Marked when it actually opens, not when the slot is claimed: an effect that
       runs twice (React's dev mode, or a dependency change) must not count as a showing. */
    if (shownThisVisit()) return;
    /* Claimed now, before the restock popup's own timer fires, so the two never stack. */
    if (!claimPopupSlot('promo')) return;

    const timer = window.setTimeout(() => {
      if (!isLive(promo)) return;
      markShown();
      setOpen(true);
    }, DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [promo, silent]);

  /* Close it if the sale ends while the page is open. */
  React.useEffect(() => {
    if (!open || !promo?.endsAt) return;
    const remaining = new Date(promo.endsAt).getTime() - Date.now();
    if (remaining <= 0) {
      setOpen(false);
      return;
    }
    /* setTimeout overflows past ~24.8 days; a sale that long re-checks on the next visit. */
    if (remaining > 2_000_000_000) return;
    const timer = window.setTimeout(() => setOpen(false), remaining);
    return () => window.clearTimeout(timer);
  }, [open, promo]);

  const close = React.useCallback(() => {
    rememberDismissal(code);
    setOpen(false);
  }, [code]);

  /* Escape closes it, as every dialog should. */
  React.useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  if (!open || !promo) return null;

  const heading = title || 'Special offer';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[hsl(var(--pig-lampblack)/0.6)] p-4 duration-200 animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-popup-title"
    >
      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        onClick={close}
        className="absolute inset-0 h-full w-full cursor-default"
      />

      <div className="relative my-auto w-full max-w-[28rem] overflow-hidden rounded-lg bg-paper text-ink shadow-lift-strong duration-500 ease-lift animate-in fade-in zoom-in-95 slide-in-from-bottom-4">
        {/* The sheet: a night bath of saffron and madder, the pack shots floated on it. */}
        <div className="relative h-40 sm:h-48">
          <MarbleBath className="absolute inset-0" pigments={FESTIVE_PIGMENTS} density={0.6} seed={2027} />
          <PackShots shots={shots} className="relative h-full px-6 pb-5" />
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-paper text-ink-soft shadow-lift transition-colors hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 pb-6 pt-5 text-center sm:px-8 sm:pb-7">
          <h2 id="promo-popup-title" className="font-display text-3xl font-semibold tracking-[-0.035em]">
            {heading}
          </h2>

          <PromoFigure promo={promo} className="mt-3 justify-center" />

          {countingDown(promo, left) && left && <CountdownBoxes left={left} className="mt-5" />}

          <CodeChip code={promo.code} className="mt-5" />

          <Link
            href="/shop"
            onClick={close}
            className="mt-4 flex h-12 w-full items-center justify-center rounded-lg bg-ink px-6 text-sm font-bold text-paper transition-colors hover:bg-pigment-indigo"
          >
            Shop the sale
          </Link>

          <p className="mt-4 text-xs leading-relaxed text-ink-soft">{promoTerms(promo)}</p>

          <button
            type="button"
            onClick={close}
            className="mt-3 text-sm text-ink-faint transition-colors hover:text-ink"
          >
            No thanks
          </button>
        </div>
      </div>
    </div>
  );
}
