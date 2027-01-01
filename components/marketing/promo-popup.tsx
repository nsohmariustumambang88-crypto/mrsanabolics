'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { MarbleBath } from '@/components/ebru/marble-bath';
import type { AdvertisedDiscount } from '@/lib/types';
import type { PromoShot } from '@/lib/catalogue/promo-showcase';
import { chatInTheWay, takePopupSlot } from './popup-slot';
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
  The promotion popup: the code named in the `hero_promo_code` setting, under the name in
  `hero_promo_title` ("New Year sale").

  Rebuilt on 31 December 2026 at the owner's request, after a competitor's Christmas popup, in
  this shop's own style: a night sheet of marbling with three pack shots floated on it, the
  figure, a countdown to the code's real end, the code with a Copy button, and every condition
  the checkout enforces. It enters with one rise and its countdown digits roll; both stop under
  `prefers-reduced-motion`.

  WHEN IT OPENS (the owner's rule, 31 December 2026: "show multiple times, every 2 minutes, but
  if cancelled 3 times don't show again"):
  - 1.5 seconds into a visit;
  - again 2 minutes after each time it is closed (the close button, No thanks, the backdrop or
    Escape), on whatever page the visitor is on, across page loads;
  - never again on this device once it has been closed 3 times for this code;
  - not again this visit once the visitor presses "Shop the sale" or copies the code: they have
    it, and that is not a close;
  - never on top of another dialog (cart, search), an open chat window, or a field being typed
    in, nor within 20 seconds of the chat card closing: it waits and tries again every few
    seconds. It does open over the chat card itself, which stays up until closed and would
    otherwise block it for the whole visit;
  - never on checkout, sign-in, account or unsubscribe pages.
  It takes the popup slot from the restock and exit popups (popup-slot.ts), which then stand down.
  Counts are per code, so a later promotion starts fresh.

  WHAT DECIDES IT IS SHOWN. The storefront layout passes `advertisedDiscount()`, which is null
  unless the code is active, inside its dates and not used up, so a paused or finished code is
  never announced. The layout is cached for a week, so the end date is ALSO checked here against
  the visitor's clock: the popup disappears the moment the sale ends, not when the page is next
  rebuilt.
*/

const DELAY_MS = 1500;
const REOPEN_AFTER_MS = 2 * 60 * 1000;
const MAX_CLOSES = 3;
const RETRY_MS = 5000;

/* localStorage, per code: how many times it was closed, and when it last was. */
const CLOSES_PREFIX = 'mranabolics-promo-closes:';
const CLOSED_AT_PREFIX = 'mranabolics-promo-closed-at:';
/* sessionStorage, per code: the visitor pressed Shop the sale or copied the code this visit. */
const ENGAGED_PREFIX = 'mranabolics-promo-engaged:';

/* Never interrupt a purchase, an account action, or leaving the list. */
const SILENT_PATHS = ['/checkout', '/auth', '/account', '/unsubscribe'];

function readNumber(storage: 'local' | 'session', key: string): number {
  try {
    const store = storage === 'local' ? window.localStorage : window.sessionStorage;
    const value = Number(store.getItem(key));
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

function write(storage: 'local' | 'session', key: string, value: string): void {
  try {
    (storage === 'local' ? window.localStorage : window.sessionStorage).setItem(key, value);
  } catch {
    /* Private mode: the popup may come back sooner or once more than the rule says. */
  }
}

/* Somebody is busy: another dialog is open, the live chat is in the way, or a field has focus. */
function busy(): boolean {
  if (document.visibilityState !== 'visible') return true;
  if (document.querySelector('[role="dialog"]:not([aria-labelledby="promo-popup-title"])')) return true;
  if (chatInTheWay(true)) return true;
  const el = document.activeElement as HTMLElement | null;
  return Boolean(el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)));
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
    if (!promo || open || silent || !isLive(promo)) return;
    if (readNumber('local', CLOSES_PREFIX + promo.code) >= MAX_CLOSES) return;
    if (readNumber('session', ENGAGED_PREFIX + promo.code)) return;
    /* Taken now, before the restock and exit popups' own timers fire, so they stand down. */
    takePopupSlot('promo');

    const closedAt = readNumber('local', CLOSED_AT_PREFIX + promo.code);
    const dueAt = Math.max(Date.now() + DELAY_MS, closedAt ? closedAt + REOPEN_AFTER_MS : 0);
    let timer = 0;
    const attempt = () => {
      if (!isLive(promo)) return;
      if (busy()) {
        timer = window.setTimeout(attempt, RETRY_MS);
        return;
      }
      setOpen(true);
    };
    timer = window.setTimeout(attempt, Math.max(0, dueAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [promo, open, silent]);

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

  /* A close: counted, and the next showing is 2 minutes from now (the effect above). */
  const close = React.useCallback(() => {
    /* Closing after copying the code is not a refusal, so it does not count towards the 3. */
    if (!readNumber('session', ENGAGED_PREFIX + code)) {
      write('local', CLOSES_PREFIX + code, String(readNumber('local', CLOSES_PREFIX + code) + 1));
      write('local', CLOSED_AT_PREFIX + code, String(Date.now()));
    }
    setOpen(false);
  }, [code]);

  /* They took the offer (Shop the sale, or copied the code): no more popups this visit. */
  const engage = React.useCallback(() => {
    write('session', ENGAGED_PREFIX + code, '1');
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

          <CodeChip code={promo.code} className="mt-5" onCopy={engage} />

          <Link
            href="/shop"
            onClick={() => {
              engage();
              setOpen(false);
            }}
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
