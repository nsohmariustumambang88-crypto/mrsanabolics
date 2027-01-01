'use client';

import * as React from 'react';
import Image from 'next/image';
import { Copy, Check } from 'lucide-react';
import type { AdvertisedDiscount } from '@/lib/types';
import type { PromoShot } from '@/lib/catalogue/promo-showcase';
import { formatPrice } from '@/lib/format';
import { MINIMUM_ORDER } from '@/lib/orders/minimum';
import { cn } from '@/lib/utils';
import { SantaHat } from './santa-hat';

/*
  The pieces the promotion is built from, shared by the popup (promo-popup.tsx), the strip above
  the header (promo-strip.tsx) and the home page band (components/home/promo-band.tsx), so the
  three never disagree about the code, the figure, the conditions or the time left.

  THE COUNTDOWN IS TO A REAL END. It counts to the code's own `endsAt`, which the checkout
  enforces: at zero the code stops working, and every piece of the promotion disappears in the
  visitor's browser at that second, whatever the cached page says. A countdown to a consequence
  that never comes is fake urgency (see the payment page's clock in CLAUDE.md); this one is not.
  It ticks only in the browser, so the HTML a cached page carries never holds a stale time, and it
  asks the server nothing.
*/

/** Shown only for a sale ending within this window; a code running for months gets no clock. */
export const COUNTDOWN_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

/** A night sheet: lamp black ground, saffron and madder inks, a white thread, indigo. */
export const FESTIVE_PIGMENTS = [
  '--pig-lampblack',
  '--pig-saffron',
  '--paper-raised',
  '--pig-madder',
  '--pig-saffron',
  '--pig-indigo-lift',
];

export type Remaining = { days: number; hours: number; minutes: number; seconds: number; total: number };

function remainingUntil(end: number): Remaining {
  const total = Math.max(0, end - Date.now());
  const s = Math.floor(total / 1000);
  return {
    days: Math.floor(s / 86_400),
    hours: Math.floor((s % 86_400) / 3_600),
    minutes: Math.floor((s % 3_600) / 60),
    seconds: s % 60,
    total,
  };
}

/** Time left, ticking once a second. Null on the server and before the first browser tick. */
export function useCountdown(endsAt: string | null | undefined): Remaining | null {
  const end = endsAt ? new Date(endsAt).getTime() : Number.NaN;
  const [left, setLeft] = React.useState<Remaining | null>(null);

  React.useEffect(() => {
    if (!Number.isFinite(end)) {
      setLeft(null);
      return;
    }
    const tick = () => setLeft(remainingUntil(end));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [end]);

  return left;
}

/** The promotion is on, with a clock: the code is live and ends inside the countdown window. */
export function countingDown(promo: AdvertisedDiscount | null, left: Remaining | null): boolean {
  return Boolean(promo?.endsAt && left && left.total > 0 && left.total <= COUNTDOWN_WINDOW_MS);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "3d 14h 22m 05s", for the strip. */
export function compactCountdown(left: Remaining): string {
  const parts = [`${left.hours}h`, `${pad(left.minutes)}m`, `${pad(left.seconds)}s`];
  return (left.days > 0 ? [`${left.days}d`, ...parts] : parts).join(' ');
}

function spoken(left: Remaining): string {
  const unit = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  return [unit(left.days, 'day'), unit(left.hours, 'hour'), unit(left.minutes, 'minute')].join(', ');
}

const UNITS = [
  ['days', 'Days'],
  ['hours', 'Hours'],
  ['minutes', 'Minutes'],
  ['seconds', 'Seconds'],
] as const;

/**
 * Four boxes, days to seconds. Each number is keyed by its value, so it rolls in as it changes;
 * `prefers-reduced-motion` stops the roll with every other animation on the site.
 */
export function CountdownBoxes({ left, className }: { left: Remaining; className?: string }) {
  return (
    <div
      role="timer"
      aria-label={`Ends in ${spoken(left)}`}
      className={cn('flex justify-center gap-2 sm:gap-3', className)}
    >
      {UNITS.map(([key, label]) => (
        <div
          key={key}
          aria-hidden="true"
          className="flex w-[4.35rem] flex-col items-center rounded-md border border-rule-strong bg-card py-2 sm:w-[4.9rem] sm:py-2.5"
        >
          <span className="block h-9 overflow-hidden sm:h-10">
            <span
              key={left[key]}
              className="block animate-countdown-tick font-mono text-[1.75rem] font-semibold leading-9 text-ink tabular sm:leading-10"
            >
              {pad(left[key])}
            </span>
          </span>
          <span className="mt-0.5 font-mono text-2xs uppercase tracking-[0.04em] text-ink-faint">{label}</span>
        </div>
      ))}
    </div>
  );
}

/** "20%" and "off", or null for a headline that is not a figure ("Free delivery"). */
export function splitHeadline(headline: string): { figure: string; rest: string } | null {
  const match = /^(\S+)\s+(off)$/.exec(headline);
  return match ? { figure: match[1], rest: match[2] } : null;
}

/**
 * The Christmas hat is worn only by a promotion that ENDS between 1 December and 10 January, so
 * the New Year sale has it and a spring sale does not, with nobody having to remember to take it
 * off. Decided from the code's own end date rather than today's date, so the server and the
 * browser always agree and the home page never shifts as the hat appears.
 */
export function festiveEnd(promo: AdvertisedDiscount): boolean {
  if (!promo.endsAt) return false;
  const end = new Date(promo.endsAt);
  const month = end.getUTCMonth();
  return month === 11 || (month === 0 && end.getUTCDate() <= 10);
}

/** The big figure: "20%" beside "off everything", in its Christmas hat while the season lasts. */
export function PromoFigure({ promo, className }: { promo: AdvertisedDiscount; className?: string }) {
  const split = splitHeadline(promo.headline);
  if (!split) {
    return <p className={cn('font-display text-4xl font-semibold tracking-[-0.04em]', className)}>{promo.headline}</p>;
  }
  const hat = festiveEnd(promo);
  return (
    <p className={cn('flex items-center gap-3', hat && 'pt-12', className)}>
      <span className="relative font-display text-[5rem] font-semibold leading-[0.85] tracking-[-0.06em] text-pigment-madder tabular">
        {split.figure}
        {hat && (
          <SantaHat className="pointer-events-none absolute -left-[0.2em] -top-[0.56em] w-[1em] origin-bottom -rotate-[15deg]" />
        )}
      </span>
      <span className="text-left font-display text-2xl font-semibold leading-[1.05] tracking-[-0.03em] text-ink">
        {split.rest}
        {promo.sitewide && (
          <>
            <br />
            everything
          </>
        )}
      </span>
    </p>
  );
}

/** The code, selectable, with a Copy button. */
export function CodeChip({ code, className, onCopy }: { code: string; className?: string; onCopy?: () => void }) {
  const [copied, setCopied] = React.useState(false);

  const copy = async () => {
    onCopy?.();
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* Clipboard refused (an insecure context or an old browser). The code is on screen and
         selectable, so nothing is lost. */
    }
  };

  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 rounded-lg border-2 border-dashed border-rule-strong bg-paper-sunk py-2.5 pl-4 pr-2.5',
        className
      )}
    >
      <span className="min-w-0 select-all truncate font-mono text-lg font-bold tracking-[0.12em] text-ink sm:text-xl">{code}</span>
      <button
        type="button"
        onClick={copy}
        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-rule-strong bg-card px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:border-pigment-indigo hover:text-pigment-indigo"
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        {copied ? 'Copied' : 'Copy'}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Code copied' : ''}
      </span>
    </div>
  );
}

/**
 * The pack shots, each on its own white tile: they were photographed on white, so white is their
 * honest ground in either theme, and the tile is opaque over the pigment (the craft floor).
 * The middle one stands taller, like the centre of a display.
 */
export function PackShots({ shots, size = 'md', className }: { shots: PromoShot[]; size?: 'md' | 'lg'; className?: string }) {
  if (!shots.length) return null;
  const middle = Math.floor(shots.length / 2);
  return (
    <div className={cn('flex items-end justify-center gap-3', className)}>
      {shots.map((shot, i) => {
        const big = i === middle && shots.length > 1;
        const width =
          size === 'lg'
            ? big
              ? 'w-32 sm:w-44 lg:w-52'
              : 'w-20 sm:w-32 lg:w-36'
            : big
              ? 'w-28 sm:w-32'
              : 'w-20 sm:w-24';
        return (
          <div key={shot.slug} className={cn('relative aspect-square shrink-0 rounded-md bg-white shadow-lift', width)}>
            <Image
              src={shot.image}
              alt={shot.name}
              fill
              sizes={size === 'lg' ? (big ? '208px' : '144px') : big ? '128px' : '96px'}
              className="object-contain p-2"
            />
          </div>
        );
      })}
    </div>
  );
}

/**
 * "Monday 4 January, 11:59pm PT". The sale ends at the end of a day in one US time zone; this
 * names the zone where it does (Pacific for NEWYEAR20), and falls back to Eastern.
 */
export function formatEnd(iso: string): string {
  const date = new Date(iso);
  const zones = [
    ['America/New_York', 'ET'],
    ['America/Los_Angeles', 'PT'],
  ] as const;
  const timeIn = (timeZone: string) =>
    new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', hour12: true })
      .format(date)
      .replace(/\s/g, '')
      .toLowerCase();
  const [timeZone, label] = zones.find(([zone]) => timeIn(zone) === '11:59pm') ?? zones[0];
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long' }).format(date);
  const dayMonth = new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'long' }).format(date);
  return `${weekday} ${dayMonth}, ${timeIn(timeZone)} ${label}`;
}

/** Every condition the checkout will enforce, in one sentence, so the headline never misleads. */
export function promoTerms(promo: AdvertisedDiscount): string {
  const scope = [promo.headline, promo.sitewide ? 'your whole order' : '', promo.condition].filter(Boolean).join(' ');
  return [
    `Enter ${promo.code} at checkout for ${scope}${promo.includesShipping ? ', shipping included' : ''}.`,
    `Your total after the discount must be ${formatPrice(MINIMUM_ORDER)} or more. One discount per order.`,
    promo.endsAt ? `Ends ${formatEnd(promo.endsAt)}.` : '',
  ]
    .filter(Boolean)
    .join(' ');
}
