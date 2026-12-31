'use client';

import * as React from 'react';
import Link from 'next/link';
import { MarbleBath } from '@/components/ebru/marble-bath';
import type { AdvertisedDiscount } from '@/lib/types';
import type { PromoShot } from '@/lib/catalogue/promo-showcase';
import {
  CodeChip,
  CountdownBoxes,
  FESTIVE_PIGMENTS,
  PackShots,
  PromoFigure,
  countingDown,
  promoTerms,
  useCountdown,
} from '@/components/marketing/promo-pieces';

/*
  The promotion's band on the home page, under the hero (31 December 2026, the owner's request,
  after a competitor's Christmas banner): the same night sheet of marbling as the popup, an
  opaque paper card with the name, the figure, the countdown, the code and the conditions, and
  the pack shots floated on the pigment beside it.

  Rendered by nobody until the visitor's browser says the code is live and ends inside the
  countdown window, so the home page, cached for a week, never shows it before it is set or
  after the sale ends.
*/

export function PromoBand({
  promo,
  title,
  shots,
}: {
  promo: AdvertisedDiscount | null;
  title: string;
  shots: PromoShot[];
}) {
  const left = useCountdown(promo?.endsAt);
  if (!promo || !left || !countingDown(promo, left)) return null;

  return (
    <section className="border-b border-rule bg-paper" aria-labelledby="promo-band-title">
      <div className="mx-auto max-w-[86rem] px-4 py-8 sm:px-6 sm:py-12 lg:px-10">
        <div className="relative overflow-hidden rounded-lg">
          <MarbleBath className="absolute inset-0" pigments={FESTIVE_PIGMENTS} density={0.55} seed={2027} />

          <div className="relative grid items-center gap-6 p-4 sm:p-8 lg:grid-cols-[minmax(0,30rem)_1fr] lg:gap-10 lg:p-12">
            <div className="rounded-lg bg-paper p-6 text-center shadow-lift sm:p-8">
              <h2 id="promo-band-title" className="font-display text-3xl font-semibold tracking-[-0.035em]">
                {title || 'Special offer'}
              </h2>
              <PromoFigure promo={promo} className="mt-3 justify-center" />
              <CountdownBoxes left={left} className="mt-5" />
              <CodeChip code={promo.code} className="mt-5" />
              <Link
                href="/shop"
                className="mt-4 flex h-12 w-full items-center justify-center rounded-lg bg-ink px-6 text-sm font-bold text-paper transition-colors hover:bg-pigment-indigo"
              >
                Shop the sale
              </Link>
              <p className="mt-4 text-xs leading-relaxed text-ink-soft">{promoTerms(promo)}</p>
            </div>

            <PackShots shots={shots} size="lg" className="pb-2" />
          </div>
        </div>
      </div>
    </section>
  );
}
