/*
  One place for the canonical host and site-level copy. Previously this was duplicated across
  the root layout's metadataBase, robots.ts, and sitemap.ts, which is three chances to drift.
*/

/*
  The canonical host. Every canonical link, the sitemap, robots.txt and all structured data are
  built from it, so a wrong value tells search engines that every page belongs to another
  site. It was a placeholder (mranabolics.example.com) until the journal was written for search.

  In order: NEXT_PUBLIC_SITE_URL when the owner sets it (do this once a custom domain exists);
  otherwise the production domain Vercel exposes to every build; otherwise local development.
  NEXT_PUBLIC_ so the value is identical in server and client code.

  The bare domain is never the answer, whichever source names it. It answers every request with
  a 308 to www, so a canonical link to it points at a redirect, and NOWPayments, which does not
  follow redirects, never delivers a payment notification sent there. Both sources do name it:
  VERCEL_PROJECT_PRODUCTION_URL is the SHORTEST custom domain, and on 6 November 2026 the project
  moved to another Vercel account with NEXT_PUBLIC_SITE_URL set to the bare domain, which turned
  every canonical on the site into mrsanabolics.com within the hour.
*/
function preferWww(url: string): string {
  return url.replace(/^https?:\/\/mrsanabolics\.com(?=[/:?#]|$)/i, 'https://www.mrsanabolics.com');
}

function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return preferWww(explicit.replace(/\/+$/, ''));
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return preferWww(`https://${vercel.replace(/\/+$/, '')}`);
  return 'http://localhost:3000';
}

export const SITE = {
  name: 'MrsAnabolics',
  url: siteUrl(),
  slogan: 'Every batch, floated and documented.',
  /** The default page title. It used to say "Lab-Tested", which nothing on the site backs. */
  tagline: 'Steroids, Peptides and SARMs by Compound',
  description:
    'Injectable and oral steroids, post-cycle, peptides and SARMs from 41 manufacturers, grouped by compound so every version can be compared by strength and price.',
} as const;

/*
  The shop's text-message number, +1 (678) 744-5868 (the owner's request, 12 December 2026).
  It replaced Telegram (@mrsanabolics) on the site the same day: the floating button at the
  bottom right (components/chat/messages-widget.tsx), and the checkout and payment pages. An sms:
  link opens the phone's own messaging app: iMessage on an iPhone, SMS on Android, Messages on a
  Mac. `?&body=` is the form both iOS and Android read for a message already written in.
  The organisation JSON-LD (sameAs) and the automated emails still name @mrsanabolics: changing
  an email template stops its job until the owner approves it again.
*/
export const TEXT_NUMBER = '+1 (678) 744-5868';
const TEXT_DIGITS = '+16787445868';

/** An sms: link to the shop, with a message already written in when one is given. */
export function textUrl(message?: string): string {
  return message ? `sms:${TEXT_DIGITS}?&body=${encodeURIComponent(message)}` : `sms:${TEXT_DIGITS}`;
}

/**
 * Each category is one drop of pigment in the same bath. The colour is a CSS custom property
 * so both substrates (paper and size) resolve it, and it is the same token everywhere the
 * category appears: navigation, filters, product cards, breadcrumbs.
 */
export function categoryPigment(slug: string): string {
  /*
    The tokens hold bare HSL triplets so Tailwind can compose them with an alpha channel, so
    they have to be wrapped before they are used as a colour. Returning the raw `var()` made
    every category pigment an invalid colour value that silently painted nothing.
  */
  return `hsl(var(--cat-${slug}, var(--pig-indigo)))`;
}

/**
 * Padding for a strip that sits directly under the header, such as the breadcrumb bar.
 *
 * The header's bull hangs past its bottom edge (components/layout/site-header.tsx), so text
 * starting at the usual gutter would sit under its folded arms. From `sm` the text starts just
 * right of the bull instead: the usual gutter, plus the bull's 8.25rem, plus a 1rem gap, so the
 * arms hang over the strip's empty left end. On phones the bull hangs only about 16px, so the
 * strip simply starts its text a little lower.
 *
 * It lives here rather than in the header because the header is a client module, and a string
 * imported from a 'use client' file into a server page is a client reference, not the string.
 * If the bull's size or the header's gutters change, change these with them.
 */
export const UNDER_HEADER_INSET =
  'px-4 pb-3 pt-5 sm:pl-[10.75rem] sm:pr-6 sm:pt-3 lg:pl-[11.75rem] lg:pr-10';

/**
 * Whether a link points at a page rendered afresh for every request (it reads the visitor's
 * session). Next prefetches every link on screen, and a prefetch of such a page is a server call
 * on every page view: the Account links in the header, tab bar and footer alone made one per
 * view. Links to these pages pass `prefetch={false}`.
 */
export function rendersPerRequest(href: string): boolean {
  return /^\/(account|auth)(\/|\?|$)/.test(href);
}

/** Deterministic per-slug seed, so a category's marbling is the same sheet on every visit. */
export function slugSeed(slug: string): number {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h % 9973);
}
