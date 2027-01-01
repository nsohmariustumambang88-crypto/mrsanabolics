# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # next dev
npm run build      # next build
npm run start      # serve production build
npm run lint       # next lint (next/core-web-vitals)
npm run typecheck  # tsc --noEmit
```

`next.config.js` sets `eslint.ignoreDuringBuilds: true`, so a green `build` proves nothing about lint — run `lint` and `typecheck` explicitly before considering a change done. No test framework is configured.

Windows note: several source files use CRLF. A `String.replace` with an LF-only multi-line needle will silently fail to match — normalize line endings in the needle, or use `sed`/the Edit tool.

## What this is

**MrsAnabolics** — renamed from "MrAnabolics" on 26 October 2026, at the owner's decision, to match the domain and to stop being confused with **mranabolics.com**, a separate London shop that Google sends "mranabolics" searches to. Every visible name, email, byline and setting says MrsAnabolics; never write the old name in new copy, and never list it as an alternate name. Internal identifiers keep `mranabolics` on purpose — the cart/wishlist localStorage keys, the `mranabolics_account` cookie and its JWT audience, the Cloudinary `mranabolics/…` folders, the repo folder — because renaming them would empty carts, sign everyone out or break every image. Sections below written before the rename still say MrAnabolics.

A Next.js 13.5 App Router storefront, originally scaffolded from the Bolt `nextjs-shadcn` template, live at **https://www.mrsanabolics.com** (the bare domain 308s to `www`). **Deployed to Vercel** from `main` of the GitHub repo `nsohmariustumambang88-crypto/mrsanabolics` — git remote **`newrepo`**. The remote `origin` (`marztuma/mranabolics`) is retired: never push to it. The new repo is **public**, so nothing secret may ever be committed: `.env*`, `backups/` and `black-friday-email.html` stay out of every commit.

**Working rules from the owner.** Run `npm run typecheck` (and `lint`) before committing. Commit and push only when the owner says "push". Customer or subscriber email goes to `mariustuma88@gmail.com` as a test first and is sent for real only on the owner's approval. API keys are not rotated unless the owner asks. **Automated jobs** (see "Automation") follow the owner's approval rule of 20 November 2026: he approves each email template once, after a test to his Gmail; from then on it sends by itself, he gets a copy of the first email of each run plus the weekly report, and any change to a template needs his OK again (its version changes and the job stops until he re-approves). One-off campaigns keep the old rule: test first, sent only on his approval.

**Current state (October 2026)**, which some older sections below predate:

- The database is **Supabase** (it was Neon — see "The database moved from Neon to Supabase"). Where a section below says "Neon" about live behaviour, read Supabase; the build-time lessons still hold.
- **Payments are connected** and the storefront checkout **creates real orders** — see "Payments and checkout, as built".
- **Email is sent** through Resend ([lib/email/resend.ts](lib/email/resend.ts)) — see "Email, as built".
- The in-house live chat is **unmounted**; since 16 December 2026 the storefront shows a **Chatwoot** live chat button (where the Telegram one was) and the WhatsApp button — see "Live chat".
- Storefront pages are kept for a **week** (`revalidate = 604800`) and refreshed on demand by admin saves; account, payment pages and admin are dynamic. See "Staying inside Vercel's free allowance".
- The storefront is in **five languages** with a country selector — see "Countries and languages".
- Reviews have **no rate limit**, and the admin can **edit** them — see "Reviews".
- **Testing, as the owner states it (3 November 2026):** an independent laboratory tests every batch, and the certificate of analysis for the batch goes out with every order. The FAQ, the home page (assurance line, trust badges, newsletter box), checkout, the About page, the welcome email and the testosterone enanthate buying guide all say so. Notes below that say "the catalogue holds no assay" or "the shop has no certificates" predate this statement: do not remove testing claims on their strength. Nothing in the code sends a certificate (the order confirmation email has no attachment), so it goes out by hand. If that ever changes, every one of those lines must change together. The owner also confirmed the same day that **parcels are insured** as well as tracked.
- **The six home-page testimonials stay, at the owner's decision (3 November 2026).** They came with the template and are attributed to named people. They were removed and restored the same day. The risk, recorded so the choice is an informed one: the FTC's rule on fake reviews and testimonials (16 CFR Part 465, in force since October 2024) carries civil penalties. One quote named a "Mass Stack Pro" bundle that the catalogue does not sell; at the owner's choice it now names Mass-Stack 500 (Ultima Pharma), a real listing, and the FAQ's "Do you sell stacks or bundles?" points to it and Mass Stack 500 Mix.
- **A $5 markdown on every product, with the old price struck through (29 November 2026, the
  owner's direction).** [scripts/markdown.mjs](scripts/markdown.mjs) set `compareAtPrice` to
  the price each product had been selling at and cut `price` by $5, after saving every price to
  `backups/markdown-*.json`. `SHOW_REFERENCE_PRICES` is on in [lib/pricing.ts](lib/pricing.ts).
  Every "was" figure is a price actually charged, and the 39 invented seed compare-at prices were
  overwritten. The sale has no end date, so the home page's "until Sunday midnight" line and
  weekly countdown were removed. `markdown.mjs --restore` ends it. Under the EU Omnibus rule a
  "was" price must be the lowest charged in the previous 30 days, so a markdown left running for
  months stops being one.
- **Stock counts are set, not counted (29 November 2026, the owner's decision).**
  [scripts/stock-mix.mjs](scripts/stock-mix.mjs) gave about 10% of products 5, 15% 7 and the
  rest 25, fixed by slug, and raised `low_stock_threshold` to 7, so "5 left" and "7 left" show.
  The owner chose this over real stock that drops as orders are paid. The risk is recorded so the
  choice stays an informed one:
  - orders do not reduce stock, so the counts never move, and returning visitors see the same
    count each time;
  - the FTC (US), the CMA (UK) and EU unfair-practices rules treat an invented "only X left" as
    misleading.

  The product page caps the quantity at the count. Previous counts are in `backups/stock-*.json`.
- `/faq` computes its **payment, delivery and minimum-order answers** from what checkout uses (`storeFaqs` in [lib/catalogue/buying-facts.ts](lib/catalogue/buying-facts.ts)); only the questions a person must answer live in [lib/data/faqs.ts](lib/data/faqs.ts), written to the database by `npm run db:seed`.

It is a full-featured production e-commerce platform. It has a Supabase Postgres database read through Prisma, a dozen route handlers under `app/api/`, server actions behind every admin screen, and a full back office at `/admin`. The catalogue, the CRM, orders, and "The admin, in full" are each real subsystems powering this business.

## Staying inside Vercel's free allowance

**On 24 November 2026 the `marz3` Hobby team was blocked** ("exceeded our fair use limits").
The site answered 402, and the blocked account refused even DNS changes. The domain's DNS then
moved to Hostinger's nameservers and the site to a new Vercel account. That evening the owner
set the rule: **only payments and the visit count may call the server on their own.** What
changed, and what to keep:

- **ISR writes are billed in 8 KB units**, so a ~110 KB product page costs ~28 per rebuild. One
  bot pass over ~800 product pages is ~20K of the 200K monthly allowance. At hourly
  revalidation that recurred all day.
- **Storefront pages are kept for a week** (`revalidate = 604800`, a literal in every page and
  in both layouts, because Next takes the smallest). Nothing on them changes except through the
  admin, and orders do not change stock. A save therefore marks stale every page that shows
  what changed:
  - `refresh()` + `pagesShowing()` in app/admin/actions.ts: the product page, its category,
    compound and maker pages, `/` and `/shop`, and the `/es` `/fr` `/de` `/it` copies of any
    translated one.
  - Settings and delivery saves: `revalidatePath('/', 'layout')`, the whole storefront.
  - Changes to the advertised code (`hero_promo_code`): the same, through
    `refreshIfAdvertised`; no other code touches the storefront.
  - Payments: `/checkout` and `/faq`.

  A new storefront read that an admin screen can change needs its own revalidation, or it lags
  a week.
- **In-memory caches last 10 seconds on the live site** (a minute while building):
  `lib/db/catalogue.ts`, `lib/settings.ts`, `lib/delivery/summary.ts`. An admin save clears
  only its own instance, so a page rebuilt elsewhere from an older copy would keep the old
  value for the week.
- **Stopped, by the owner's rule:**
  - the cart copy to `/api/basket` on every cart change (store-provider);
  - search logging (`useSearchLog` is a no-op);
  - `/api/geo`: the country preselection now comes from the browser's time zone, in
    country-provider.tsx.

  The routes stay, unused.
- **The owner's one exception (27 November 2026): ONE daily timer for the reminders, and the
  basket saved at checkout only.** `vercel.json` holds exactly one cron, `/api/cron/daily` at
  14:00 UTC (15:00–16:00 Lagos time), which runs the reminder jobs in one call (see
  "Automation"); a test fails if a second cron is added. The checkout saves the basket once per
  visit (`checkout: true`), never on every cart change. Everything else above stays stopped.
- **Still on:** payments (the payment page polls status every 10 s, not 5, while visible), the
  visit counter `/api/track`, Vercel Web Analytics, and the Friday offer check.
- **No prefetch** where it costs server work: product cards, and links to `/account` and `/auth`
  (`rendersPerRequest()` in lib/site.ts). Next prefetches every link on screen in production,
  so a shop page built up to 24 product pages nobody opened.
- **robots.txt turns away SEO-tool crawlers** (Ahrefs, Semrush, MJ12, Dot, BLEX, DataForSeo,
  Barkrowler, serpstat, Seekport, Petal, Bytespider). Search engines and AI assistants keep
  full access.
- **Every deploy empties the page cache**, so the next bot pass rebuilds everything. Batch
  changes into fewer pushes, and do not run live e2e suites more than needed. `hero-offer-e2e.mjs`
  assumes the old 60-second cache and needs rewriting before it is run again.
- **Pushed on 29 November 2026:**
  - Admin links do not prefetch: they go through
    [components/admin/admin-link.tsx](components/admin/admin-link.tsx), which defaults to
    `prefetch={false}`.
  - The vercel.app copy of the site 308s to `www`, except `/api`, `/_next` and `/_vercel`
    (next.config.js), so crons, webhooks and open pages keep working.
  - A Vercel Firewall rule blocks Meta's AI crawlers `meta-webindexer` and
    `meta-externalagent`, at the owner's decision (29 November 2026). `facebookexternalhit`,
    which builds link previews, is still allowed.
  - A second rule, "Block China (bot traffic)", denies mainland China (`geo_country` CN),
    except `/api/webhooks` and `/api/cron` (the owner's decision, 26 December 2026). A crawler
    there walked the site one page per visit: 390 "visitors" in a week, 250 on 25 December,
    none from a search engine. The admin's Analytics shows country codes, and CN had been read
    as Canada. Hong Kong (HK) is not affected.
  - DNS is now only on Hostinger's nameservers; the Vercel pair was removed on 29 November 2026.

## Security limits (7 December 2026)

An audit that day looked for ways a stranger could run the free plans out or fill the database.
What was found, and what was changed (deployed on 11 December 2026):
- **Already sound:** every admin route and server action re-checks the session
  (`requireAdmin`/`getCurrentAdmin`, or a local `admin()` wrapper around them); RLS is on for
  every table and `anon`/`authenticated` hold no grants; the database was 26 MB of 500 MB; no
  secret is in the public repo or its history; the webhook, cron, upload and payment-proof
  routes fail closed.
- **Checkout had no limit.** `placeCheckoutOrder` now refuses beyond 6 orders per connection
  per 10 minutes (in memory), 6 per email address per hour and 30 shop-wide per 10 minutes
  (database counts), caps text lengths, and allows at most 40 lines of 1–100 each. A script
  could otherwise create fake orders, each emailing support@ through Resend's daily quota and
  (for crypto) opening a NOWPayments invoice.
- **`/api/track` minted a visitor row for every cookieless request.** New visitors are now
  capped at 30 per address per 10 minutes, the address held only in memory
  ([lib/rate-limit.ts](lib/rate-limit.ts)).
- **`/api/subscribe` sends welcome email 1 at once**, so it could mail strangers from many
  addresses. It pauses for everyone above 40 sign-ups in an hour.
- **Headers:** `nosniff`, `X-Frame-Options: SAMEORIGIN` with `frame-ancestors 'self'`,
  `Referrer-Policy`, a `Permissions-Policy` (camera left alone for screenshot uploads), and no
  `X-Powered-By`, all from next.config.js.
- **Packages:** `zod`, `next-cloudinary` and `@supabase/supabase-js` were unused and removed;
  `npm audit fix` cleared the rest that had a compatible fix. Still flagged: Next 13.5 itself
  (fixes are in 14.2+; none of its advisories applies here: no server action calls `redirect`,
  the admin does not rely on middleware alone, and Next's image optimiser is not used) and the
  eslint toolchain, which never runs on the site. `npm audit fix --omit=dev` prunes dev
  packages (sharp, tsx, prisma) from the local node_modules; run `npm install` after it.
- **Not changed, by the owner's earlier decision:** `/api/review` has no rate limit.
- **Vercel Firewall:** one rate-limit rule on `/api/` (excluding `/api/webhooks` and
  `/api/cron`) was meant to be the cross-instance defence; Hobby allows 3 custom rules, 1 of
  them rate limiting. **It was never added**: on 26 December 2026 the project had only the Meta
  rule, and the China rule was added beside it, leaving one slot. The CLI on this machine is
  now signed in to the `og-2066` team, so rules can be read and added through the API with its
  token (scratchpad `firewall.mjs` that day).

## Architecture

**Data layer — Postgres via Prisma, on Supabase since September 2026** (it was Neon; see "The database moved from Neon to Supabase"). The catalogue lives in the database. [prisma/schema.prisma](prisma/schema.prisma) models Product (owning Specification, ProductFaq and Review rows), Category, Brand, BlogPost, Testimonial and Faq.

All reads go through [lib/db/catalogue.ts](lib/db/catalogue.ts), which returns the **same flat shapes** declared in [lib/types.ts](lib/types.ts) that the old arrays returned — so the storage change stops at that one file and no UI component knows about Prisma. It starts with `import 'server-only'`: importing it from a client component is a build error, not a runtime attempt to open a database connection in the browser.

[lib/data/](lib/data/) is now **seed source only**. It is the input to `prisma/seed.ts` and must not be imported by app code; the seed treats those arrays as the authority, so product copy stays verbatim.

```bash
npm run db:push     # sync the schema (uses DIRECT_URL — a transaction pooler cannot run DDL)
npm run db:seed     # idempotent upsert from lib/data
npm run db:studio   # browse the data
```

**Two connection strings.** `DATABASE_URL` is Supabase's **transaction pooler** (port 6543) and carries `pgbouncer=true&connection_limit=5&pool_timeout=30&connect_timeout=15`; `DIRECT_URL` is the **session pooler** (port 5432), for `db push`. Both use the `aws-0-us-east-1.pooler.supabase.com` host — never Supabase's "direct connection" host, which is IPv6-only and unreachable from Vercel and most home connections. A password containing `@ # / ? %` must be URL-encoded. Both values live in `.env` (gitignored; `.env.example` is the template) and in Vercel as **sensitive** variables, which cannot be read back — `vercel env pull` shows `[SENSITIVE]`. Never put a database URL behind `NEXT_PUBLIC_`; that ships it to the browser.

`connection_limit=1` is wrong here, whatever older notes said: the storefront layout and the home page run reads side by side, and with one connection and a ~0.5s round trip they queue past Prisma's 10-second pool timeout (`P2024`).

**Reads are memoised per process, not per page.** The storefront layout needs the catalogue on every route it renders. Querying per page made the build take minutes and then fail with `ECONNRESET`. `unstable_cache` did **not** dedupe across prerenders in Next 13.5, so `catalogue.ts` uses a small per-closure TTL memo (60s) instead, and every derived read — by slug, by category, by brand, related — filters that one list in memory. `next.config.js` also sets `experimental.cpus: 1`, because parallel prerender workers each opened their own connection and Neon reset them.

**The browser does not hold the catalogue.** [components/providers/catalogue-provider.tsx](components/providers/catalogue-provider.tsx) receives **categories and brands only** from the storefront layout and exposes `useCategories()` / `useBrands()`. It used to carry every product too (`useProducts()`), which put 502 KB of JSON — about 660 KB of payload — on every page so a few components could filter in the browser. Removing it took the home page from 907 KB to 345 KB and product pages from 693 KB to 111 KB. Products now reach the client three ways, and a new component should use one of them rather than re-add products to the context:

- **As props from a server page** — the home sections get their photo samples picked in `app/(storefront)/page.tsx`. Shared constants for that live in [components/home/home-samples.ts](components/home/home-samples.ts), a plain module: a value exported from a `'use client'` file and imported into a server component arrives as a client reference, not the value.
- **From [app/api/catalogue/route.ts](app/api/catalogue/route.ts)** via [components/shop/use-catalogue-search.ts](components/shop/use-catalogue-search.ts) — the shop browser (24 per page, "Show more"), the search dialog (debounced) and the wishlist (`?ids=`). The route filters the same memoised read the pages use. The hook drops a reply that arrives after a newer one, and keeps "loading" separate from "nothing found".
- **From the cart's own snapshot** — cart and checkout thumbnails use `CartItem.image`.

A second, smaller provider — [components/providers/settings-provider.tsx](components/providers/settings-provider.tsx) — carries the handful of site settings client components need.

**Referential integrity surfaced a real bug.** Two products carry brand "MrAnabolics" (slug `mranabolics`) that never had a row in the brands array — the hand-written data held that contradiction silently, a foreign key cannot. The seed derives any brand a product actually references rather than editing product copy, which is why there are 9 brands and a `/brands/mranabolics` page.

`lib/data/{products,categories,brands}.ts` are **gone**, along with the 12 template fixture products they held. The catalogue is generated from the store's own photographs — see "The catalogue is the photo library". `lib/data/` still holds `blog.ts`, `testimonials.ts` and `faqs.ts`, which `prisma/seed.ts` reads and which remain hand-written.

`getRelatedProducts` degrades relatedness deliberately — same category, then same manufacturer, then the rest of the catalogue — so a row of four always fills. Several categories hold only one product.

**Server/client split.** This is the load-bearing rule. Routes are **server components** that own metadata and JSON-LD; interactivity lives in a client child:

- `app/product/[slug]/page.tsx` → `components/product/product-detail.tsx`
- `app/shop/page.tsx` → `components/shop/shop-browser.tsx` (in `<Suspense>`, because it reads `useSearchParams`)
- `app/account/page.tsx` → `components/account/account-view.tsx` (same reason)

`app/page.tsx`, `/categories`, `/brands`, `/brands/[slug]`, `/blog`, `/blog/[slug]`, `/faq`, `/about` are server components. `/contact`, `/auth`, `/checkout` are still client components — they are pure forms with no metadata needs beyond the layout default.

**Adding a route with SEO means starting from a server page.** `export const metadata` in a `'use client'` file is a build error, not a silent no-op. Dynamic routes use `generateMetadata`, and brands and journal posts still enumerate themselves with `generateStaticParams`.

**Product pages deliberately do NOT.** `generateStaticParams` in `app/(storefront)/product/[slug]/page.tsx` returns an empty array, so the ~790 product pages are rendered on first request and cached by `revalidate`, not built ahead of time. Enumerating them made the build prerender 882 pages, each reading Neon — a deploy with 792 chances to fail on a database that suspends when idle, and it did fail exactly that way. The build is now 89 pages. **Nothing about SEO changed:** the first response is still fully server-rendered with its title, description and JSON-LD, `/sitemap.xml` still lists all 856 URLs, and an unknown slug still 404s. What changed is only when the HTML is produced.

`/sitemap.xml` is `force-dynamic` for the same reason — it enumerates the whole catalogue from four reads, and doing that inside Next's static-generation budget failed a build on its own while every other page passed. `next.config.js` also raises `staticPageGenerationTimeout` to 180s: headroom for a cold Neon start, not a fix for slow data.

**Structured data** is emitted as `<script type="application/ld+json">` from server components so it lands in the first response. Product pages carry Product + Offer + BreadcrumbList, plus AggregateRating + Review **only where approved reviews exist** and FAQPage only where the product has FAQs — a rating of 0 from 0 reviews is not a rating, and search engines flag it as invalid. The breadcrumb carries the compound group when the category has one. Verify changes against the built HTML in `.next/server/app/`, not the dev DOM.

**Canonical host** lives once in [lib/site.ts](lib/site.ts) as `SITE.url`, consumed by `metadataBase`, `app/robots.ts`, and `app/sitemap.ts`. It used to be hardcoded in three places. `SITE.url` turns the bare `mrsanabolics.com` into `www` whatever the environment says: the bare domain 308s, NOWPayments' IPN does not follow redirects, and both `NEXT_PUBLIC_SITE_URL` (set bare when the project moved Vercel accounts on 6 November 2026) and `VERCEL_PROJECT_PRODUCTION_URL` (the *shortest* custom domain) have named it. Build absolute links from `SITE.url`, never from `process.env.NEXT_PUBLIC_SITE_URL` directly. `robots.ts` disallows `/account`, `/checkout`, `/auth`, and the sitemap deliberately omits them.

**Global state.** [components/providers/store-provider.tsx](components/providers/store-provider.tsx) is the only store: cart, wishlist, and the open state of the cart drawer and search dialog. It persists to `localStorage` under `mranabolics-cart` / `mranabolics-wishlist`, gated behind a `hydrated` flag so the initial empty state never overwrites saved data — preserve that gate when adding persisted fields. `useStore()` throws outside the provider.

**Layout shell.** [app/layout.tsx](app/layout.tsx) mounts `AnnouncementBar`, `SiteHeader`, `main`, `SiteFooter`, plus `CartDrawer` and `SearchDialog` at the root. Overlays open from anywhere via `setCartOpen` / `setSearchOpen`, never by rendering a second instance. The first child of `<body>` is the Impeccable direction contract as an HTML comment — it must survive the production build; grep the built output for `39094e04` if you touch the layout.

## Images: Cloudinary

Delivery goes through Cloudinary. Only `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` is set — the cloud name is public (it is in every image URL) and is all that serving requires. **The API secret is not in this project and must never be**, least of all behind a `NEXT_PUBLIC_` prefix, which inlines a value into the browser bundle. Uploads would need it, and would live in a route handler.

**Custom loader, not Next's optimiser.** [next.config.js](next.config.js) sets `images.loader: 'custom'` pointing at [lib/cloudinary-loader.ts](lib/cloudinary-loader.ts). `next/image` still generates a responsive srcset, but every candidate is a Cloudinary transformation — so the origin never resizes anything and the host's own image optimiser is never invoked. That is the point on any serverless host: Vercel bills image optimisation per source image, and this route bypasses it entirely. This replaced `images.unoptimized: true`, which existed only because images were hot-linked and Next could not process them.

**Two delivery types, one helper.** [lib/cloudinary.ts](lib/cloudinary.ts) decides by shape:

- a value starting with `http` → **fetch** delivery. Cloudinary pulls, optimises and edge-caches the remote original. No upload, no credentials. This is how journal photography is served, and it is why **the database still stores origin URLs** — records stay portable and delivery is a rendering concern, not a data one.
- anything else → **upload** delivery, treated as a public ID. Uploading real product photography means storing public IDs in Postgres; the helper switches automatically with no component changes.

Without a cloud name every helper returns the source URL untouched, so the site renders correctly with Cloudinary unconfigured — a missing env var costs quality, never the page.

**Catalogue imagery is real raster, generated and uploaded.** `npm run images:generate` renders each product plate to a 1200x1300 PNG with sharp, uploads it to `mranabolics/products/<slug>`, and writes the public ID into `Product.images`. Idempotent: the public ID is the slug and the upload is `overwrite + invalidate`, so re-running replaces the asset and clears the edge cache rather than accumulating copies. Plate colours are parsed out of `app/globals.css` at generation time, so the tokens stay the single source of truth.

[lib/plate-svg.ts](lib/plate-svg.ts) holds the geometry once. The rasteriser renders it with literal hex; `ProductPlate` renders the same function with CSS-variable colours as a **fallback** for a product with no uploaded image. Two copies of that geometry would drift.

**The marking is DOM text, never baked into the raster.** Burning it in would ship whatever mono font existed on the build machine (JetBrains Mono is loaded by next/font in the browser and is not installed on the OS), and text inside an image cannot be selected, translated or read aloud. The design hook caught exactly this. Keeping it live also means a spec change relabels every surface with no regeneration.

**Upload path.** [lib/cloudinary-upload.ts](lib/cloudinary-upload.ts) is the implementation and carries **no** `server-only` guard, because build scripts run in plain Node where that guard throws. App code imports [lib/cloudinary-server.ts](lib/cloudinary-server.ts), which adds it. The secret is protected either way — Next only inlines `NEXT_PUBLIC_*` into client bundles — so the guard is defence in depth, not the primary control.

[app/api/upload/route.ts](app/api/upload/route.ts) is **gated on `ADMIN_UPLOAD_TOKEN` and fails closed when it is unset.** An open upload route lets anyone fill the account and host arbitrary files on the domain. Two modes: multipart (file passes through the server, 10MB cap, image types only) and `{ mode: "sign" }` (returns a short-lived signature so the browser uploads straight to Cloudinary and the file never touches the server). Swap the token check for a session check when auth lands.

**Scripts must load `.env` explicitly** — `node --env-file=.env --import tsx …`. An earlier version only worked because importing `PrismaClient` loads `.env` as a side effect, which broke the moment a script did not touch Prisma.

**`sizes` is load-bearing.** Every `<Image fill>` sets it. It tells the browser which srcset candidate to take before layout, and getting it wrong pulls a 3840w file into a 112px thumbnail. Measured: a card at 431px correctly requests the 640w WebP at ~15KB, against a 72KB JPEG origin.

**The photo library lives under `mranabolics/library/`, never `mranabolics/products/`.** Real product
photography (the `mranabolic files` folder: `<category>/<subcategory>/<Name - Brand>.<ext>`) is
uploaded by `npm run images:upload-library -- "<folder>"`, which mirrors the folder tree into
Cloudinary as `mranabolics/library/<category>/<subcategory>/<name-slug>` and writes
[prisma/image-library.json](prisma/image-library.json): public ID, delivery URL, parsed brand,
dimensions and an MD5 per file. It keeps the products folder untouched because that folder's
public IDs are product slugs with `overwrite: true` — uploading library files there under guessed
names is how one product's image silently replaces another's. Attaching a library image to a
product is a separate step: copy the public ID into `Product.images`.

The script refuses to run if two files would slugify to the same public ID, keeps the source
format rather than `uploadBuffer`'s PNG default, and is resumable — the manifest records each
source file's size and mtime, so a re-run uploads only what changed (`--force` re-uploads all,
`--dry-run` prints the plan). Each asset is tagged `library`, its category and subcategory, so the
Media Library can be filtered the same way the folder is.

## Collection pages: the shop's pages for search

**`/shop/<category>` and `/shop/<category>/<compound>` are the pages built to be found.** Nine
categories and 38 compound groups, each a real route with its own title, `<h1>`, copy, questions
and structured data. They replaced `/shop?category=x&group=y`, which could never rank: those
addresses served the shop's own title, declared **`/shop` as their canonical**, rendered no
heading, and — because `ShopBrowser` reads `useSearchParams` and is therefore client-rendered —
put **not one product link** in the HTML a crawler received. The sitemap listed nine of them
anyway, so the site was asking to be indexed at URLs whose pages disowned themselves.

- [lib/catalogue/paths.ts](lib/catalogue/paths.ts) owns every collection address. A group's segment
  comes from its **display name**, not the folder key it is stored under: the keys are what the
  photographs were filed as (`enantat`, `armidex`, `litrozole`, `steroids` for the blends) and
  nobody searches for those. Renaming a group changes its URL; add a redirect if that happens.
- [lib/db/collections.ts](lib/db/collections.ts) builds the collections from the memoised
  `getProducts()`, so the pages, the `/shop` directory and the sitemap share one read. Everything a
  page states about stock — listings, manufacturers, strengths, forms, price range — is computed
  there, never written down.
- [lib/catalogue/collection-copy.ts](lib/catalogue/collection-copy.ts) holds the only thing that
  cannot be computed: one or two factual sentences on what each compound **is**, and a category
  intro. The journal's editorial policy applies — no dosing, no protocols, no effect claims.
- [lib/catalogue/collection-faq.ts](lib/catalogue/collection-faq.ts) answers from the data, or
  points at the article that answers properly. **Check the law article before writing a legal
  sentence here**: "prescription-only medicine" is false for trenbolone, boldenone and MENT, which
  are not licensed human medicines anywhere, so the steroid answer states each country's control
  status instead.
- Every compound page (English and translated) asks **"Is there a … coupon or discount code?"**
  (2 December 2026, from Search Console coupon searches). It states Friday 5% only while
  `friday_offer_enabled` is on, and the checkout newsletter box's "up to 15% off your next order".
  It never prints the WELCOME15 code. If the Friday rules or the subscriber offer change, change
  this answer in both files (lib/catalogue/collection-faq.ts, lib/i18n/collection-faq.ts).
- The group page says listings are **"filed under"** the compound, not that each one is it. Some
  folders hold neighbours — the Enanthate folder carries blends and a trestolone ester — and until
  they are refiled in the admin the page must not claim more than the catalogue knows.

`/shop` keeps its client browser, with the heading moved into the Suspense fallback (which is what
a crawler gets) and `CatalogueDirectory` beneath it linking every category and compound. Every
product is now reachable by links alone: `/shop` → category → compound → product.

## The catalogue is the photo library

**Products come from the store's own photographs, not from hand-written arrays.** The folder
`mranabolic files` is the taxonomy: its top level is the category, its second level (where there
is one) is the compound group, and each named file is a product. `npm run db:seed-catalogue`
([prisma/seed-catalogue.ts](prisma/seed-catalogue.ts)) reads [prisma/image-library.json](prisma/image-library.json)
against [lib/catalogue/taxonomy.ts](lib/catalogue/taxonomy.ts) and writes Category, Brand and
Product rows — 9 categories, 41 manufacturers, ~790 products, each with its photograph as
`images[0]`. The 12 template fixture products and `lib/data/{products,categories,brands}.ts` are
gone; `prisma/seed.ts` now seeds only testimonials and FAQs (the journal has its own seed — see "The journal").

**What the seed refuses to invent.** No ratings, review counts or reviews (zero and empty — the
product page hides the review block and says "No reviews yet"; the JSON-LD omits
`aggregateRating`). No dosing. No copy beyond what the file name and folder state.

**Prices are real and belong to the admin.** In October 2026 the owner confirmed the prices in
the database as the store's real selling prices; nothing should describe them as placeholders or
estimates. `baselinePrice()` in the taxonomy prices only a brand-new product the seed is
creating, which has no price yet. Neither a seed re-run nor `--refresh` writes a price, stock,
flag or rating to an existing row (and `--refresh` skips rows re-filed by hand), and
`db:import-neon` does not copy prices onto matched products. Prices are changed with the
admin's inline price editor. Merchandising flags (best seller / new / deal / trending) are the first four listings
of each group, deterministically — a starting position for staff to change, not a judgement.

**Name parsing is the fragile part.** Files are `Name - Brand.ext`, inconsistently. `splitTitle`
recognises the manufacturer by matching the END of the title against `BRAND_ALIASES` (longest
alias first, after collapsing case and punctuation), so a dash inside a product name cannot be
mistaken for the separator and "Hilma Pharma" / "Hima Biocare" fold onto one brand. A strength
is the LAST number standing on its own — "CJC-1295", "MK677", "3-Test" are names — with a
short exclusion list (`NUMBER_IS_NAME`) for peptides whose number IS the name ("BPC 157").
Files named by a 32-hex hash are skipped; 35 are byte-identical to a named file, 10 have no
named twin. `--dry-run` prints every parsed row without touching the database; use it before
adding aliases.

**Two levels, one `Category` table.** `Product.subcategory` / `subcategoryName` carry the second
folder level as plain columns rather than a table, because the list is small and only ever
filters within a category. `/shop?category=x&group=y` is the address; the shop browser derives
the group list from the products themselves and drops `group` whenever `category` changes.
Product breadcrumbs (visible and JSON-LD) carry the group. `ContactStage` still has no CUSTOMER.

**The browser gets a projection, and only a page of it.** `ProductSummary` (lib/types.ts) — id,
names, slugs, price, flags, short description, first image, first specification — is what cards,
search, filters and the cart are typed against; the product page reads the full `Product`
server-side. Since the catalogue left the layout context (see "The browser does not hold the
catalogue"), the browser receives summaries only for what it is showing.

**Photographs and plates coexist.** `isPhotograph()` in product-plate.tsx tells them apart by
public-ID prefix (`mranabolics/library/` vs `mranabolics/products/`). Photographs render
`object-contain` with no marking overlay (their label is in the picture; 17% are not square and
a cover crop took their caps off); plates keep `object-cover` and the live marking. The gallery
caption switches with them. `npm run images:generate` now skips any product that already has a
photograph — rendering a plate for one would overwrite the photo's public ID.

**Seeding Neon in bulk means `createMany`, and existing rows are left alone.** One statement per
row through the pooler — even inside a batched `$transaction([...])` — was 792 × 3 statements at
~1.2s each, three quarters of an hour. The seed writes products with `createMany` a hundred at a
time, reads their ids back in one query, and `createMany`s the specifications: about twenty round
trips. It re-checks slugs against the database at the moment of each flush, because a run
interrupted mid-batch keeps landing rows after the next run has looked. A row that already
exists is NOT rewritten — after the first run the admin owns prices, stock and flags, and a re-run
must add new photographs without undoing that work; `--refresh` forces the slow per-row rewrite
when the taxonomy or copy generator changes. If you stop a seed with TaskStop, check for the
orphaned `node … seed-catalogue.ts` process before starting another: two writers collide on
the unique slug and the second one dies mid-batch.

Category pigments: the `--cat-*` tokens in globals.css and `vesselFor()` in plate-svg.ts are
keyed to the nine real slugs; a category added to the taxonomy needs both.

## Product notes ("From the shop")

**171 product pages carry a note written for that one listing** (50 on 11 November 2026, 50 more
on 2 December 2026, less the deleted Beltropin 100, 29 on 8 December 2026 and 43 on
28 December 2026), because the
rest of a product page is template text shared by ~790 products and search engines treat such
pages as near-duplicates. The notes are in [lib/catalogue/product-notes.ts](lib/catalogue/product-notes.ts),
keyed by slug, rendered server-side by [components/product/product-note.tsx](components/product/product-note.tsx)
under the photo and buy panel, and used as the Product JSON-LD `description`. The first 50 were
the product pages Google had sent the most visitors to.

- Every fact comes from the pack in the product's photograph, the listing, or arithmetic on the
  two. Where a photograph cannot be read, the note says so. No dosing, effects, benefits or
  purity claims, and nothing in a customer's voice: the heading says the shop wrote it.
- **Prices are never written into the prose.** `{price}`, `{perMg}` and `{perIu}` are filled in
  from the live price at render time; `packMg`/`packIu` are set only when the label shows both
  strength and pack size. A note using a figure it lacks is not shown at all.
- Reading the photographs turned up listing errors (ampoules listed as vials, Genotropin pens as
  powder vials, MTren 5 as trenbolone, a boldenone blend named without boldenone, two strengths
  missing); those 12 rows were corrected in the database the same day. If a listing a note
  describes is refiled or re-photographed, re-read the note. Still unresolved: both Roid Plus
  "1250" listings have an unreadable stock photograph, and their notes call the strength
  unconfirmed.
- **A second fifty were added on 2 December 2026**: the product pages with the most Search
  Console impressions that had no note yet. They carry `checked: DECEMBER` (each note may name
  its own read date; the rest use `NOTES_CHECKED`). The two semaglutide listings were skipped,
  because their packs say "for laboratory research only" and "not for human consumption", and
  the owner had research wording taken off the site. The photographs showed listing errors that
  were **not** corrected in the database, and the notes describe the pack as it is: Trestolone E
  100 (Deus) is ten 1 ml ampoules, not a vial; Anabold 25 (Omega Lab) is a 25 mg/mL injectable,
  listed as a tablet; Supermed 10 (Deus) is methyldrostanolone (re-filed under Superdrol on
  6 December 2026, its note re-read);
  Testolone RAD-140 has no strength in the listing (the label says 10 mg, 50 tablets);
  and 3Trenabull 150 is listed twice (Trenbolone and Testosterone Blends) with one photograph.
  If any of these rows is fixed, re-read its note.
- **A third batch of 29 was added on 8 December 2026** (`checked: DECEMBER_8`): Testosterone E
  300 (Pharmaqo US), which Search Console listed as crawled but not indexed, then the product
  pages with the most impressions in the 1 December performance export that had no note. HCG
  5000 (Pharmaqo US), TB-500 (Deus) and Follistion 344 (Ultima) were skipped because their
  packs say "for laboratory research" or "not for human consumption". The photographs showed
  listing errors, **corrected in the database on 11 December 2026** at the owner's word (the
  previous rows are in `backups/listing-fixes-*.json`), and the notes that had pointed them out
  were re-worded:
  - Stanozolol 50 (Hilma) and Mastermed E 200 (Deus): ampoules, not vials, with Contents
    "10 ampoules × 1 ml" (Mastermed's compound now drostanolone enanthate).
  - Evimed 60 (Deus): moved from Immune Boosters to Post Cycle → Raloxifene (Evista), with
    strength, form and compound.
  - Stenabolic 10: maker set to Intex Pharma (its pouch); the slug still says
    `unlisted-manufacturer`, kept so the address does not change.
  - Andarine 25, Stenabolic 10 and Accutane 20: tablets, not capsules, with their counts.
  - RIP 400 (Intex): moved from Testosterone Enanthate to Blends, its "testosterone enanthate"
    compound removed (the pack's contents list cannot be read).

  These are hand corrections to generated copy: `db:seed-catalogue --refresh` skips only rows
  re-filed to another category or group (Evimed, RIP 400), so it would put "vial" and "capsule"
  back on the other five. The Anavar 25 (Hutech Labs) note says the pouch in the photograph
  expired in April 2024. If any of these rows is changed again, re-read its note.
- **A fourth batch of 43 was added on 28 December 2026** (`checked: DECEMBER_28`), at the
  owner's request: every listing without a note on `/shop/injectables/testosterone-enanthate`
  (17), `/shop/injectables/nandrolone` (19) and `/shop/injectables/trenbolone` (7), so all 61
  listings on those pages now have one. Google's December 2026 core update (2–18 December) had
  cut Google visits to exactly these three pages (page_views, 1–23 November against 7–27
  December: enanthate 23 → 5, trenbolone 18 → 6, nandrolone 13 → 2) while their guides held.
  None was skipped: no pack says "for laboratory research" or "not for human consumption".
  `packMg` is set only where the label gives the strength per mL (or the total) and the fill,
  so the Nakon Medical and Ryzen labels ("250mg" on a "10ml vial") get no price per milligram,
  though the enanthate guide's table computes one for them, and for Hutech Enantat 250 and
  British Dragon Testabol 250, whose photographs show no full strength. The photographs showed
  listing errors. **Corrected in the database the same day, at the owner's word** (the previous
  rows are in `backups/listing-fixes-2026-12-28*.json`; the notes that had pointed them out were
  re-worded):
  - Ampoules listed as "Injectable, vial", now "Injectable, ampoule" with a Contents row where the
    count shows: Testomed E 250, Decamed 250, Decamed PP 100, 3-Trenbomed 150 and Paramed 76.5
    (Deus, "10 ampoules × 1 ml"); Deca Durabolin 200 mg (Gomeisa, "10 ampoules × 1 ml", its
    strength corrected from "200 mg" to 200 mg/mL, in the nandrolone guide's table too); ParaPLex
    76.5 (XT Labs, "5 ampoules × 1 ml", so 382.5 mg a box); Testos 250 and Tremilad 150 (Driada,
    count not shown, so no Contents row).
  - Tren 100 (Ultima) is labelled trenbolone acetate: its Compound row and ingredients now say
    "Trenbolone acetate".
  - Decamed PP 100's ingredients said "Nandrolone decanoate" while its Compound row said
    phenylpropionate; ingredients now say "Nandrolone phenylpropionate".

  `db:seed-catalogue --refresh` would put "vial" back on all nine and undo the Compound and
  Contents rows; none of them was re-filed, so it does not skip them. Left as they are, because
  the photograph cannot settle them:
  - Four Deus ampoule photographs show a 2019 date: "Mfg. 04/2019" on Decamed 250, Decamed PP
    100 and Paramed 76.5, and "04/2019" with its label cut off on Testomed E 250. The notes say
    so and tell the buyer to check the expiry on their own ampoules.
  - Testosterone E 300 (Pharmaqo, $70) and Testosterone E 300 (Pharmaqo US, $60) share one
    photograph (identical MD5) whose label names no maker. **Not a duplicate, and both are kept:**
    Pharmaqo and Pharmaqo US are two lines the shop sells (28 and 45 photo files), and 24 of
    Pharmaqo's photographs are byte-identical to a Pharmaqo US one (Anavar, Winstrol, Clomid,
    Testosterone P 100…). A shared photograph across those two makers is how the files came,
    not a sign of one product listed twice.
  - Testo Enanthate 500 shares the Roid Plus stock photograph with the 1250 enanthate and
    cypionate listings; the cartons read "5x5 ml", so what one listing contains is unknown.
  - Enantat 250 (Hutech Labs): the vial reads "Test® E 25…", not Enantat.
  - Deca Durabolin 200 (Ryzen): the label says "Nandrolone Injection", no ester.
  - No strength on the pack, only in the listing: Fortebull 250 and Decabull 300 (Bull Pharma
    boxes, which also name no compound), Nandecos 200, Nanphenylos 100, Hexos 75, Testos 250
    and Tremilad 150 (Driada), Testabol 250 (British Dragon).
- **The Beltropin duplicate was resolved on 3 December 2026.** Beltropin 100 ($195, from the
  first photo import) and the Beltropin 100iu HGH Injection Kit (added on 6 November 2026 at the
  owner's own price of $99.99, now $94.99) showed the same 10 × 10 IU carton. The owner kept the
  kit: the old row was deleted (its full record is in `backups/`), its note removed, and
  `/product/beltropin-100-beligas-pharmaceuticals` is a permanent redirect to the kit in
  next.config.js. The HGH guides, the Beligas brand page and the Growth Hormone page already
  linked to the kit. A product removed as a duplicate should get the same kind of redirect.
- **Ten more duplicates were removed on 14 December 2026**, at the owner's word ("fix all").
  The photo library held the same file (identical MD5 in prisma/image-library.json) in two
  folders, so the seed made two rows, one of them filed wrongly. These were found while building
  the guide tables. The wrong copy was deleted, the right one kept, and each old address is a
  permanent redirect in next.config.js. None of the deleted rows had an order or a review; the
  full rows are in `backups/listing-fixes-*.json`. The ten:
  - Stanoil 100, listed as tablets (it is a vial);
  - Alphastan 10, Stanobull 10 and Primobull 25, listed as injectables (they are tablets);
  - Mast P 100, filed under testosterone propionate (it is drostanolone);
  - Sustamed 250, filed under undecanoate (it is a blend);
  - two of the three Multi-Ester Test 400 rows (enanthate, propionate);
  - TRT Formula's anastrozole-tablet row;
  - RIP 200's propionate row.

  Four kept rows were corrected from their own photographs:
  - Multi-Ester Test 400 is now under Testosterone Blends (label: "Testosterone Blend", 400 mg/mL,
    10 ml).
  - TRT Formula is under Blends, with testosterone cypionate 200 mg and anastrozole 0.5 mg per mL.
  - RIP 200 is under Blends with no compound. **Its photograph shows Intex "RIP-150, Rip Mix
    150mg/ml"** (drostanolone propionate, testosterone propionate and trenbolone acetate, 50 mg
    each), so its name and strength are still the owner's to confirm.
  - Tbolrow has its strength, 10 mg × 50 tablets.

  `db:seed-catalogue --refresh` skips the re-filed rows, but would wipe Tbolrow's strength.
  3Trenabull 150 is still listed twice (Trenbolone and Testosterone Blends).
- **Newer packaging photos (6 December 2026, the owner's request).** A customer asked for the
  batch and expiry of Hutech Labs Anavar 25 because its photo shows MFG 04/2022, EXP 04/2024.
  The owner asked for newer pictures on the most-visited product pages, from the cloud. The 40
  product pages with the most visitors over 60 days were checked against their makers' own
  websites:
  - **Already current**, with photos identical to the maker's: Nakon Medical, Deus Medical,
    Driada Medical, Hilma Biocare, Intex Pharma and Pharmaqo. Pharmaqo's March 2026 Anavar 50
    image says 50 tablets where ours says 60, and its small print is garbled, so it was not used.
  - **No maker's site found:** Hutech Labs (the domain is a placeholder), Aslan Pharma, Omega
    Lab, British Dragon and Roid Plus. Photos copied from other shops prove nothing about
    packaging and are someone else's pictures, so none were taken. **The owner's rule
    (6 December 2026): keep the photo a listing already has, replace it only when the maker's
    own website shows newer packaging, and never ask him to photograph stock or send pictures.**
  - **Bull Pharma changed its packaging in November 2025.** Superbull 500, Boldebull 200 and
    both 3Trenabull 150 listings now show Bull Pharma's own pictures, uploaded to
    `mranabolics/library/bull-pharma-2025/`, source URLs in each asset's context. The old
    photos' IDs are in `backups/photos-bull-pharma-*.json`. Bull Pharma's 3Trenabull page shows
    a Trenabull 75 vial, so 3Trenabull has its box only. The three notes were re-read
    (`BULL_PHOTOS`). The new vial labels read "500 mg / 10 ml" and "200 mg / 10 ml", which does
    not say per millilitre or per vial, and the notes say so. `db:seed-catalogue --refresh` no
    longer rewrites `images`, which would have put the old photos back.

## Products added from demand research (6 December 2026)

At the owner's request, the search demand for compounds the shop did not sell was measured, and
**21 products were added** at prices he approved (no compare-at price: they were never sold
higher). Script: `add-products` in that session's scratchpad; the re-filed rows' previous
state is in `backups/refile-glp1-superdrol-*.json`.

- **The evidence.** Google Trends, worldwide, 12 months, against Anavar (30 listings) as the
  yardstick: tirzepatide about 14×, semaglutide about 10×, retatrutide about 9× (now level with
  tirzepatide and above semaglutide), GHK-Cu and tesamorelin about 1.6–2×, oral minoxidil 1.4×,
  kamagra about 1×, MOTS-c 0.6×, enclomiphene 0.7×, kisspeptin and raloxifene about 0.2×,
  superdrol 0.15×. Every term fell sharply in October 2026 at once, which is Google's data, not
  demand. On-site searches that found nothing included "ozempic" and "methyltrienolone".
- **Only makers we already stock, only their own photographs.** Deus Medical, Hilma Biocare and
  Driada Medical list these on their sites; each photo's source URL is in the Cloudinary
  asset's context (`maker-photo` tag). Hilma's pictures were trimmed of their white canvas.
  Not added because no maker we carry lists them: tesamorelin from more brands, kamagra (Ajanta),
  oral minoxidil, kisspeptin. Ultima's Superdrol picture shows an Ultima-Femara blister beside
  the box, so it was not used. Deus's retatrutide and tirzepatide packs print "For laboratory
  research only"; the owner chose to list them knowing that (Deus is the only maker with
  retatrutide). The listings' own text says nothing about research.
- **Three new groups**, and existing rows re-filed into them:
  - `/shop/peptides/glp-1-semaglutide-tirzepatide-retatrutide`: the seven new GLP-1 listings
    plus the existing semaglutide (Deus, Ultima, Crowx), Tirzerow and Gomeisa cagrilintide.
    Cagrilintide is an amylin analogue, filed there because shoppers look for them together.
  - `/shop/orals/superdrol-methasterone`: Superdrolyn (Driada) and Supermed 10 (Deus), which
    had been filed under Methyltestosterone. That page now holds only Methyl1Test 10, which is
    methyl-1-testosterone, a different compound.
  - `/shop/post-cycle/raloxifene-evista`: Raloxos (Driada).
  Enclomiphene (Hilma, Driada) joined Deus's Enclomimed under Clomid. GHK-Cu, MOTS-c, BPC-157,
  NAD+, SS-31 and HMG are under Peptides. Group text is in `GROUP_COPY`; the search aliases
  (ozempic, wegovy, rybelsus, mounjaro, zepbound, reta, superdrol, methasterone, evista…) are in
  lib/search/match.ts.
- **Driada's tablet cartons show no strength.** Superdrolyn 10 mg, Enclomilad 12.5 mg and
  Raloxos 30 mg (100 tablets each) come from Driada's product pages, and the listings say so.
  Driada's BPC-157 carton says "10 MG / ML" where the vial says "10 MG / VIAL".
- **Supply is the owner's to confirm.** He approved the list; if a supplier cannot get one,
  mark it out of stock in the admin rather than deleting it (orders keep their snapshot).

## The design system: ebru

The visual world is **ebru** (Turkish paper marbling), chosen by the user. Read the direction contract in `app/layout.tsx` before making visual decisions; `DESIGN.md` records the system as built.

**Two substrates, one pigment set.** Light is the lifted sheet (warm handmade paper); dark is the bath (thickened water). These are the *same world under different light*, not an inverted palette. Both are defined in [app/globals.css](app/globals.css) from one historical pigment set — indigo, madder, saffron, verdigris, lamp black. Light is the default; `next-themes` runs with `enableSystem={false}` because the brief explicitly rejected dark-first.

**Tokens.** The shadcn contract (`--background`, `--primary`, `--border`, …) is preserved and mapped onto world tokens, so all 40 `components/ui/*` primitives keep working. Prefer the world tokens in new code: `bg-paper`, `bg-card`, `text-ink`, `text-ink-soft`, `text-ink-faint`, `border-rule`, `border-rule-strong`, `text-pigment-indigo`, `pigment-madder`, `pigment-saffron`, `pigment-verdigris`.

Four token distinctions exist because collapsing them visibly broke the build during review — do not merge them back:

| Token | Why it is separate |
|---|---|
| `--size-coat` | The bath's ground coat. Deliberately **not** the sheet's value; when it was `--paper-raised`, ~48% of the hero field read as bare paper. |
| `--field-indigo` / `--on-field` | Large indigo **fields** go deeper on dark while text and rules lift. Lifting the field turned bands into pale blocks brighter than their own page. |
| `--plate-size` / `--plate-band` | Product plates need their own tones; reusing page paper made every band dark-on-dark and collapsed the dark plates to bare outlines. |
| `--cat-*` | Dark values track the **light** theme's saturation. Raising saturation as well as lightness turned madder into hot orange and verdigris into lime. |

`--plate-ink` runs the other way: it is defined **once, on bare `:root`, and never redefined for dark**. The plate raster is generated from the light tokens and uploaded, so it stays a pale sheet on a dark page; an ink that lifted with the substrate put pale text on it and the marking dropped to 1.9:1. `ProductPlate` therefore picks its ink by render path — `text-plate-ink` over the raster, `text-ink-soft` over the inline SVG, which *is* drawn live from the flipping `--plate-*` tokens.

**Category pigments.** Each of the 11 categories owns one colour, used identically in nav, filters, product-card plate rules, and breadcrumbs. Always go through `categoryPigment(slug)` from `lib/site.ts` — the raw `--cat-*` tokens are bare HSL triplets and are **not valid CSS colours** until wrapped in `hsl()`. Using the token directly paints nothing, silently.

**Marbling engine.** [components/ebru/marbling.ts](components/ebru/marbling.ts) is a real area-preserving displacement model (drop + tine), not a texture — Float32Array points, per-blot bounding boxes, and a displacement cutoff make the density affordable. Drop radius is **solved from a coverage target** (`N·πr² = 3·area`), never keyed to canvas size: keying it to `unit` made small canvases render nearly bare. `composeSheet` lays the ground coat, throws battal contacts, combs both axes, then places one `swirl()` (bülbül yuvası) at a fixed position rather than a rolled one.

[components/ebru/marble-bath.tsx](components/ebru/marble-bath.tsx) renders it. **Index 0 of `pigments` is the coat, not an ink.** `density` (0–1) trades fidelity for time — decorative fields run 0.45–0.7. The hero used to open on a bath at density 1 that the visitor could comb (`interactive`); at the owner's direction the hero no longer has a bath at all — see "The hero's right-hand column is the promotion". `interactive` is now used by nothing, and the home page's first marbling is further down. Composition is lazy via IntersectionObserver, so a dozen baths don't block the main thread. Pass a stable `pigments` array reference; inline arrays re-run the effect every render.

**Catalogue imagery is the store's own photography, with an authored fallback.** Every product in the catalogue carries a photograph from the store's files (see "The catalogue is the photo library"). [components/product/product-plate.tsx](components/product/product-plate.tsx) still draws a product as its shipping vessel on a floated ground in the category pigment, deterministic per slug — but only for a product with no photograph, and the gallery caption says which one the visitor is looking at. Journal editorial photography is real stock printed through the `.duotone` SVG press filters defined in `app/layout.tsx`.

**Hairline grids.** Sections use `grid gap-px bg-rule`, where the rules are the container colour showing through the gap. A short final row therefore leaves a bare rule-coloured box — always close it with `<GridFillers>` ([components/layout/grid-fillers.tsx](components/layout/grid-fillers.tsx)) or use `<ProductGrid>`, which does it for you.

`GridFillers` takes one tier per breakpoint that changes the column count, because a filler that closes the row at one width is wrong at the next. `ProductGrid` steps **2 / 3 / 4** (`md`, `xl`) rather than jumping 2 → 4: at 1024px four columns put each card near 240px and wrapped most product names onto three lines. Changing a column count means changing the card's `sizes` in the same commit — a stale `sizes` is how a 1200w file lands in a 190px thumbnail.

**Product cards follow a reference store the owner chose (19 November 2026).** That store
("CALIBER", a local Next.js 16 project at localhost:3000) was studied with REA, and its card
was copied in this site's own colours. The card has no box: a 5:4 `bg-paper-sunk` tile with a
4px radius. The pack shot has 9% padding and is `mix-blend-multiply` (normal in dark). On hover
the photo eases to 105% over 0.7s (`ease-lift`, the same `cubic-bezier(.16,1,.3,1)` the
reference calls expo-out) and the name underlines. The heart is a frosted 32px square beside
the link, never inside it, and does `active:scale-90`. Below the tile: a bold name with two
lines reserved, the maker and strength in 11px caps, a heavy price, and the stock dot where the
reference shows a rating. "Add to cart" stays at the foot at the owner's request.
`ProductGrid` now uses the reference's open gaps (`gap-x-3 gap-y-7`, `md:gap-x-5 md:gap-y-10`)
instead of the hairline grid, so it no longer needs `GridFillers`. Its columns are unchanged.

**Scroll reveal** ([components/motion/scroll-reveal.tsx](components/motion/scroll-reveal.tsx),
mounted once in the storefront layout) animates anything marked `data-reveal`. It copies the
reference's GSAP `ScrollTrigger.batch`: rise 28px and fade over 0.8s, 70ms apart, once. It needs
no library: an IntersectionObserver sets `data-reveal-state` and a CSS animation in globals.css
plays it, so the element's own transitions are untouched. On first load, what is already on
screen is never hidden. Elements added later (Show more, client navigation) rise in. React's
double effect in development once left every below-fold card invisible, so a mount re-observes
`hidden` elements. `prefers-reduced-motion` now stops every transition and animation
site-wide, as the reference does.

**The app shell** was built on 20 November 2026 from the same reference store, at the owner's
request ("make it a web app and desktop app").
- **Phone tab bar** ([tab-bar.tsx](components/layout/tab-bar.tsx)), below `md`: Home, Shop,
  Wishlist, Account and Cart on an ink bar, with counts on Wishlist and Cart and a 3px rule that
  slides over the active tab. It is hidden on checkout. While it shows it sets `data-tabbar` on
  `<html>`, and the unlayered rules at the foot of globals.css pad the page and lift the
  WhatsApp/Telegram buttons (`data-float-widget`) and the product buy bar (`data-buybar-el`)
  above it. `viewport-fit=cover` in the root metadata makes the safe-area insets real on
  iPhones. It reads `?tab=wishlist` from `location` after navigation, never through
  `useSearchParams`, which would push every static page into client rendering.
- **Header**: frosted paper (`bg-[hsl(var(--paper)/0.9)] backdrop-blur-md`), still sticky.
  Transparency on our colour tokens must be written as `hsl(var(--token)/a)`, because
  `bg-paper/85` paints nothing: the tokens are bare HSL triplets.
- **Splash** ([splash.tsx](components/layout/splash.tsx)) plays once per session: the bull and
  the name rise, a pigment rule fills, and the sheet wipes up. It takes about one second (it was
  two until 28 December 2026, when the owner asked for it shorter so the page shows sooner), and
  a tap skips it. `SPLASH_BOOT`, inline in the storefront layout, marks `data-splash="seen"` before
  the first paint when the session has had it or motion is reduced. A Windows machine with
  animations turned off reports reduced motion, so its user never sees the splash.
- **The theme switch** moves its knob first and calls `setTheme` two frames later, and
  `MarbleBath` recomposes on a theme change only when the browser is idle. Chrome had flagged
  the switch for a 200ms INP.
- **BullMark** sets `aspect-ratio: 320/292` because `h-auto` overrides its height attribute.
  Chrome's Issues panel reported the lazy bull as an image with no explicit dimensions, and
  after the fix it reports nothing on the home, shop and account pages.
- **Sign-in and account pages** (21 November 2026, after the reference store's welcome and
  profile screens). `/auth` has one "Sign in / Create account" switch at the top, filled 48px
  fields, and a full-width ink button (`AUTH_BUTTON`, shared with the reset page). It no longer
  repeats the bull and name under the header. **Form fields must be 16px** (`text-base`): an
  iPhone zooms the page into any smaller field and leaves it zoomed. `/account` opens on an ink
  panel with the person's initial, then the sections as rows on phones (a side list from `lg`).
  **Sections switch in the browser**: everything they show arrives with the page, so a tap
  calls `history.pushState(window.history.state, …)` and asks the server nothing. Copying
  Next's state is what lets back and forward restore the page; Next 13.5 ignores a popstate
  with null state. Because Next's router never sees that `?tab=`, the tab bar's Account button
  cannot rely on its link there: it sends `ACCOUNT_OPEN_EVENT`
  ([account-tabs.ts](components/account/account-tabs.ts)), the account view cancels it, and the
  link's navigation is skipped. A signed-out visitor is sent to `/auth?next=/account?tab=…`.
- **`/wishlist`** is the saved products, open to everybody (they live in the browser). It was
  a tab of `/account`, which sent anyone signed out who pressed Wishlist to a sign-in form.
  `/account?tab=wishlist` redirects there; robots.ts disallows it. `useStore().hydrated` says
  when the browser's list has been read, so the page does not flash "Nothing saved yet".
- **`size-*` comes from a plugin in tailwind.config.ts.** This project is on Tailwind 3.3,
  which has no `size-*` utility, and the class silently generated nothing. Until 21 November
  2026 the product card's stock dot rendered at 0×0, its heart lost its 32px square, and the
  tab bar's icons fell back to lucide's 24px. Check a new utility exists in 3.3 before using it.
  `node --env-file=.env .impeccable/account-shell-e2e.mjs` (with `BASE` set to a running
  server) drives all of this at 390px and deletes its probe account.

**Craft rules this build holds to** (from the Impeccable craft floor — violating them is a regression):
- Chips and cards sitting over live pigment are **opaque**. Translucent ones lost legibility against the field.
- No kicker/eyebrow labels above headings. `SectionHeading` has no `eyebrow` prop by design.
- No glass/blur as decoration, no gradient text, no glowing accents. Shadows carry offset *and* blur.
- **Motion is limited to what the owner has asked for.** Since 20 November 2026 that list is:
  - the home page's featured carousel (see "The hero's right-hand column is the promotion");
  - the product card's photo zoom and press feedback, and the scroll reveal (above);
  - the phone tab bar's sliding rule;
  - the once-per-session splash (below);
  - the promotion popup's rise as it opens and the countdown digits rolling as they change
    (31 December 2026; see "The promotion: popup, strip and home band").

  Everything else stays still, and `prefers-reduced-motion` stops all of it. Before that the
  build carried a hero reveal, card lifts, arrow slides and dot pops; all of them were removed at
  the owner's direction and are not to come back unasked. `MarbleBath` still accepts `animate`, but it defaults to `false` — the bath paints composed. Hover still responds, in colour only. `framer-motion` is in `package.json` and imported by nothing; the client bundle does not carry it. There is no scrolling marquee.
- Icons are lucide or authored SVG at consistent stroke weight — never emoji.
- Browser surfaces (selection, caret, scrollbars, focus rings, tabular numerals) are themed in `globals.css`.

**The logo is the owner's bull, alone, and it sits outside the palette on purpose.** [components/brand/bull-mark.tsx](components/brand/bull-mark.tsx) renders the owner's red bull illustration on transparency, with nothing around it. A first version put it on a gold coin with a drip; the owner asked for the bull only, so the coin, the gold and their `ignoreValues` are gone. It replaced the ebru drop mark everywhere: header, footer, sign-in, account, the checkout "placed" screen and the admin login. It is a `next/image` with `unoptimized`, and that flag is load-bearing: the Cloudinary loader treats any non-http `src` as a public ID.

**In the header the bull hangs below the bar.** That is the owner's reference: the head sits in the header and the folded arms hang over the page. The in-flow span holds the bull's place at the row's height, and the bull is positioned inside it, taller than it. It overhangs about 31px on desktop, 20px once the page has scrolled, and 16px on phones. The bull is `pointer-events-none`, so the overhang does not swallow clicks meant for the page. Two consequences to keep in mind:

- **A strip directly under the header must clear the arms.** The breadcrumb bars on product, brand and journal pages use `UNDER_HEADER_INSET` from [lib/site.ts](lib/site.ts): from `sm` the text starts right of the bull, and on phones it starts a little lower. A new page that puts text at the top-left under the header needs the same. The constant lives in `lib/site.ts` and not in the header because a string imported from a `'use client'` module into a server page is a client reference, not the string.
- **The phone header is sized to fit a 360px screen exactly.** The row has an 80px bull, the name at `text-base`, and the three buttons, with tighter gaps below `sm`. Widening any of them brings back horizontal scrolling at 360px.

`npm run brand:build` ([scripts/make-brand.mjs](scripts/make-brand.mjs)) turns `brand/bull.png` (the supplied file; it is really a JPEG) into `public/brand/bull.webp`, `app/icon.png` and `app/apple-icon.png`. It changes no colour. It only removes the white the bull was drawn on: a flood fill from the image border, so white inside the drawing survives, and the one-pixel edge is "un-mixed" so the dark theme shows no pale halo. The served bull is 320px WebP, about 25 KB. A 512px PNG was 396 KB, which is a lot for a logo on every page. The favicon is the bull on transparency; the home-screen icon is the bull on white, because iOS paints a transparent one onto black. Re-run the script if the source image changes. The outputs are committed, and `BULL_WIDTH`/`BULL_HEIGHT` in bull-mark.tsx must match what it prints.

The illustration is the owner's bull mark. Verify licensing compliance with legal counsel to ensure trademark and IP rights are properly secured.

**Type.** Familjen Grotesk (`font-display`), Archivo (`font-sans`), JetBrains Mono (`font-mono`, for assay figures, prices, labels). Mono is for data and measurement, not for a "technical" costume. Use `.tabular` on numbers that align.

## The admin: a second, borrowed design system

**`/admin` does not run on ebru. It runs on wp-admin.** The user asked for the WordPress
dashboard, so [app/admin/wp-admin.css](app/admin/wp-admin.css) is a transcription of the
WordPress "fresh" scheme (5.7+): `#1d2327` menu, `#2271b1` accent, `#f0f0f1` field,
`#c3c4c7` borders, system font stack at 13px. Values are literal rather than derived from
our palette, because deriving them is how a copy drifts into an approximation.

**Every rule is scoped under `.wp-admin`, and that scope is load-bearing.** The two systems
define overlapping ideas — border, background, muted text — with incompatible values, so an
unscoped `--border` would poison both. The class is applied once in
`app/admin/(dashboard)/layout.tsx` and once in `app/admin/login/page.tsx` (that route sits
outside the dashboard layout, so it imports the sheet itself or renders unstyled).

**Component classes lose to Tailwind utilities unless you help them.** Next emits layout CSS
*after* the Tailwind sheet, so `.wp-input { width: 100% }` and a `w-[4.5rem]` utility tie on
specificity and the later one wins — which is the stylesheet. That rendered the inline stock
field full width and left the mobile-only menu toggle on desktop. The fix is the override
block at the foot of wp-admin.css: `.wp-admin .wp-w-auto`, `.wp-input-narrow`,
`.wp-hide-desktop` are one class more specific, so they win on merit rather than order.
Reach for those rather than a Tailwind width or `!important`.

**783px, not 768px.** wp-admin switches to the off-canvas menu at 783px; Tailwind's `md` is
768. Mixing them strands the menu toggle in a 15px band with no way to open navigation. Use
`min-[783px]:` or the `wp-hide-*` classes, never `md:`.

**The design hook is off for the admin.** `app/admin/**` and `components/admin/**` are in
`detector.ignoreFiles` in `.impeccable/config.json`. Every colour and size there is outside
DESIGN.md *by design* — that is what importing another product's interface means. Do not
"fix" those findings back toward ebru tokens.

**What is mapped onto what.** WordPress's chrome is wired to real functions, not reproduced as
ornament: the comment bubble counts `Review` rows, "+ New" opens Add Product, and the Quick
Draft widget is a working create form that posts through the same `createProduct` action as
the full screen, so there is one validation path. The list table keeps the two behaviours that
are correctness rather than style — selection pruned on filter change, and delete confirming
by name.

**Attaching a picture: create first, upload second.** The Cloudinary public ID *is* the
product slug and uploads are `overwrite: true`, so uploading before the row exists means
uploading under a guessed slug — and a guess that collided would silently replace another
product's image. [components/admin/attach-image.ts](components/admin/attach-image.ts) therefore
creates the product, takes the unique slug the server actually assigned, and only then uploads.
[components/admin/image-field.tsx](components/admin/image-field.tsx) holds the File in memory
with an object-URL preview until that point; it does not upload on selection. Both add flows
(Add New and the dashboard's Quick Add) and the edit screen go through this one path.

The upload route keeps the source container — `FORMAT_FOR[file.type]` — instead of
`uploadBuffer`'s `format: 'png'` default. PNG is right for the generated plates, which are flat
vector art; re-encoding a photograph to PNG can triple it, and the plan has a storage cap.
Delivery still negotiates AVIF/WebP per request through `f_auto`.

**Harnesses.** All of them take `--env-file=.env`, because the admin sign-in comes from
`ADMIN_EMAIL` / `ADMIN_PASSWORD` there and none of them carries a fallback literal.
`node --env-file=.env .impeccable/wp-shot.mjs '[{"name":..,"path":..,"width":..}]'` logs in and
captures admin screens, failing loudly if it lands on the login page or finds no stylesheet.
`node --env-file=.env .impeccable/wp-e2e.mjs` creates a product through Quick Add, asserts it
reaches the list table, the right category and the public product page, then deletes it again —
confirming the delete against the database rather than against the re-rendered table.
`node --env-file=.env .impeccable/wp-upload-e2e.mjs` does the same with a file attached, following
it into Cloudinary, into the Neon row, back into the list as a thumbnail and onto the storefront,
then deletes both the row and the asset.

When writing an assertion like this, watch the URL pattern: `/admin/products/[^/]+$` matches
`/admin/products/new` as readily as `/admin/products/<id>`, so a wait on it resolves instantly on
the page you are already standing on and every later check runs against a half-finished state.
That produced three convincing false failures before it was spotted.

## Customer accounts

`/auth` and `/account` are **real**, and so is **forgot password** (October 2026):

- `/auth?mode=forgot` posts to `/api/account/forgot`, which always answers the same sentence ("if
  there is an account with that address…"), is rate limited per IP and has a honeypot.
  `requestPasswordReset` in [lib/account/password-reset.ts](lib/account/password-reset.ts) mails
  only an existing **Customer**'s stored address, at most once a minute.
- The link is `/auth/reset?token=<32 random bytes, base64url>`. Only its SHA-256 is stored, on
  `Customer.resetTokenHash` (unique, so no email rides in the URL), with `resetTokenExpiresAt`
  60 minutes on. The page checks it server-side first and sets `referrer: no-referrer`.
- `/api/account/reset` sets the password through `checkCustomerPassword`, spends the token with a
  conditional `updateMany` (two tabs cannot both use it), bumps `sessionVersion` (every other
  session dies), signs the person in, and sends a "your password was changed" email.
  `changeCustomerPassword` also clears any outstanding link.
- A shopper who only ever checked out has a Contact but no Customer, so no email is sent; the
  form's follow-up note tells them to open an account with the same address, where their orders
  appear. The old `lib/email/password-reset.ts` wrote to `Contact.password`, which sign-in never
  reads, and was deleted; `Contact.password`/`passwordResetToken`/`passwordResetExpiresAt` are
  dead columns.

**The security boundary is two constants, not a conditional.** `lib/account/session.ts` is a
near-copy of `lib/auth/session.ts` differing in the cookie name (`mranabolics_account`) and the
JWT **audience** (`mranabolics:account`). Because `jwtVerify` is given an audience, a customer
token is *cryptographically refused* by the admin reader rather than merely failing a role check.
One module with a `role` field in the payload would put that boundary behind an `if`, and an `if`
is something a later refactor can get wrong. `account-e2e.mjs` asserts a customer session hitting
`/admin` is bounced.

**A `Customer` points at a `Contact`; it does not duplicate one.** Registering upserts the contact
by email, so an order recorded by phone before the person ever opened an account still appears in
their history — `/account` finds orders through `contactId`, not through the customer row.

**Opening an account is not marketing consent.** Registration writes no `Subscriber`, and the
suite asserts it. The newsletter box is separate and carries its own consent sentence. This is the
same rule `lib/crm/contacts.ts` keeps by having no "create and subscribe" helper.

**Sign-in never says which half was wrong**, and spends the same time either way — a dummy bcrypt
compare runs when the address is unknown, so the timing does not leak what the shared message
hides. Registration is the deliberate exception: it *does* reveal that an address is taken,
because the alternative is somebody holding a password that will never work with no way to find
out why. Every service that hides this sends an email instead, and this one cannot. Rate limiting
is the mitigation.

`window.location.assign` after a successful sign-in, never `router.push`: the session arrives as a
`Set-Cookie` and every server component has to run again. A client push re-uses the RSC payload
rendered for an anonymous visitor, and the header keeps saying "Sign in" to somebody who just did.

```bash
node --env-file=.env .impeccable/account-e2e.mjs   # needs the app running
```

## The journal

The journal (`/blog`, and the section near the foot of the home page) started as six sourced articles written for search. Other sessions then added some 35 unsourced SEO articles; on 26 October 2026 the 20 built around doses, cycles and stacks were retired and the 6 that duplicated a sourced article were merged into it — all 26 redirect through `retired.json`. On 30 October 2026 the last 9 unsourced articles were dealt with: 5 rewritten with verified sources and no dosing (what-are-anabolic-steroids, how-to-buy-steroids-online-safely, wada-banned-list-explained, best-underground-labs-vs-pharmaceutical, post-cycle-therapy-complete-guide — `updated` 2026-10-30, original `date` kept) and 4 folded into them or into a sourced original (how-do-steroids-work, steroid-suppliers-which-are-legit, best-place-to-buy-testosterone, sarms-vs-steroids-which-is-better), redirecting through `retired.json`. None of the 9 had search traffic worth keeping (48 views since tracking began, 4 from search). It now holds **25, every one sourced**: the six originals, the testosterone enanthate buying guide, the five rewrites, two growth hormone articles (6 November 2026), the nandrolone decanoate and NPP guide and the trenbolone guide (both 10 November 2026). Those last two were chosen from the site's own data: the retired `nandrolone-deca-durabolin-guide` was the article Google sent most visitors to, and `trenbolone-cycle-guide-dosage` still drew Google visitors while "tren" was the most-typed on-site search, so each redirect in `retired.json` now points at its new guide instead of the shop page. **Seven compound guides were added on 14 December 2026** (dated 13 December), chosen from the Search Console export of 1 December, where Winstrol, Anavar, Turinabol, Primobolan and Anadrol searches drew impressions with no guide to land on: Winstrol, Anavar (the 2023 FDA withdrawal, quoted from the Federal Register), testosterone cypionate vs enanthate vs propionate, Turinabol, Anadrol (the 2004 Anadrol-50 label; Drugs@FDA lists the product as discontinued), Primobolan, and boldenone (Equipoise). At the owner's decision they have **no law section yet** ("we will add that soon"). Their listing tables are dated 13 December 2026, filled by a script from the database, and leave out listings whose own photograph contradicts them. Their lead photographs are two existing Pexels pictures reused as placeholders. The retired `boldenone-eq-equipoise-guide` (531 Google impressions from September to November) and `testosterone-enanthate-vs-propionate` now redirect to the boldenone and testosterone guides. The trenbolone guide (`trenbolone-acetate-enanthate-parabolan-guide`) has no human label to quote, because the only approvals it found are cattle implants (21 CFR 522.2476–2478); it lists the trenbolone page's two MTren 5 products separately, because their packs say metribolone (methyltrienolone), not trenbolone. Its listing table is dated 10 November 2026; if the catalogue is refiled, its counts need a revision. **Two health articles were added on 19 December 2026**, with no law section (the owner's decision, like the seven guides): `bpc-157-peptides-fda-hhs-wada-2026` (the FDA's April 2026 Category 2 removals, the HHS peptide policy of 30 October 2026, the FDA proposed rule of 15 December 2026 with comments until 16 February 2027, the 2027 WADA List, the TGA's testing) and `testosterone-therapy-fda-label-changes-2026` (the February 2025 class-wide labels, TRAVERSE, the December 2025 panel, the April 2026 low-libido invitation, the June 2026 requested label updates). The same day the testosterone enanthate, nandrolone and trenbolone guides were repriced to the $5 markdown (tables dated 19 December 2026). A GLP-1 article was held back: an honest one would say that Lilly calls selling retatrutide to consumers illegal, which is law content and undercuts the GLP-1 listings; it is the owner's call. Compound shop pages list their own guide first under "Before you buy" — `GROUP_ARTICLES` and `groupArticles()` in [lib/catalogue/collection-copy.ts](lib/catalogue/collection-copy.ts), used by the English and translated group pages; a new compound guide should be added there too. The buying-safely guide says plainly that this shop sells without a prescription and that its payment methods are a warning sign by regulators' checklists; if the checkout's methods change, its "Read this honestly" callout must change with them. Since 14 December 2026 that callout, and the "Payment" line of all ten compound guides, say checkout takes cryptocurrency (Bitcoin or Ethereum) or Cash App, where the customer buys Bitcoin in the app and sends it (see "Cash App, as Bitcoin"). Bank transfer and the old $Cashtag Cash App stay switched off; switching either back on, or the Cash App option off, means changing those eleven articles. The WADA article names the 2026 List and the 2021 Code "until 31 December 2026" and the 2027 instruments after — revise it in January 2027. `/llms.txt` lists only articles with sources. The six originals: reading a certificate of analysis (featured), spotting counterfeit steroids, what HPLC and mass spectrometry can prove, whether SARMs are legal, steroid law in the US/UK/Canada/Australia, and the health risks. The editorial policy they follow is on the About page (`/about#editorial-policy`) and is binding on any new article: **every factual claim cited to a primary source, no dosing or protocols, the byline is the organisation, dates are real.**

**Where it lives.** Each body is Markdown at `content/journal/<slug>.md`; its title, search title and description, photograph, FAQs and numbered sources are in [lib/data/journal.ts](lib/data/journal.ts). `npm run db:seed-journal` writes them to Neon and **refuses the whole run** if a `[^n]` has no source, a source is never cited, a `[[figure:key]]` does not exist, more than one article is featured, or an excerpt exceeds 165 characters. Existing rows are skipped unless `--refresh`, because the admin can edit them; `--refresh --only=a,b` rewrites just the named articles and leaves every other row (and its admin edits) alone; `--dry-run` writes nothing. The Markdown dialect and renderer are [components/journal/article-body.tsx](components/journal/article-body.tsx) — no HTML injection. Figures are drawn in [components/journal/figures.tsx](components/journal/figures.tsx) as live text, not images.

**The law is folded, not removed** (owner's decision, 13 November 2026). `## Heading {fold}` renders that section closed under its heading (a native `<details>`; the text stays in the page, which is what keeps it from being hidden text in Google's eyes). The three buying guides fold "The law where you live", and the explainer and buying-safely articles fold their "is it legal" sections; the law articles themselves are untouched. On the shop pages the legal-position answer is a folded `FaqItem`, the "Do you need a prescription? Yes" question is gone, and the "Where can I buy" answer carries `DELIVERY_PROMISE` (plain, unmarked, tracked and insured, from the FAQ). The same day, as an experiment the owner wants to watch, the guides, the buying-safely and explainer articles, their "is it legal" answers and the /faq answer stopped describing **import and online-supply rules**: each country now gets its control status (and, where a source says so, the possession rule). Where cutting only the import sentence would have left "possession is not an offence" standing alone (UK, Canada), that sentence went too, so nothing reads as "legal to order". The sources only those sentences cited (21 U.S.C. 829 and 952, MDR 2001 reg 4 and Sched 4, SI 2012/973, the Customs (Prohibited Imports) Regulations) were dropped and citations renumbered. The law article (`anabolic-steroids-law-us-uk-canada-australia`) and the HGH and SARMs law articles still state the import rules in full, and every folded section links to it. Do not phrase any of it as "nothing to worry about".

**Retired addresses.** The six template posts (a PCT "protocol", a stack-design guide, and four unsourced five-sentence pieces) contradicted the policy and are off the site. Their text is kept verbatim in `lib/data/blog.ts`. [content/journal/retired.json](content/journal/retired.json) is read by BOTH `next.config.js` (permanent redirect to the closest replacement) and the journal seed (deletes the row, and refuses to publish an article at a retired slug or redirect to one that does not exist). `prisma/seed.ts` no longer touches blog posts — it used to upsert them, which would have republished a withdrawn article behind its own redirect.

**Research that failed, and why the topics are what they are.** Sources for law were read from the legislation itself (govinfo, legislation.gov.uk, laws-lois.justice.gc.ca, legislation.gov.au, Queensland legislation); secondary legal summaries were vendor blogs. Research on dosing, PCT, esters and peptides was deliberately not pursued. Things checked and found to be commonly misstated: the UK personal-import exemption has covered **in-person carriage only** since 23 April 2012 (SI 2012/973); Australian steroid imports are Schedule **7A** (reg 5G) of the Customs (Prohibited Imports) Regulations, not Schedule 8; Queensland lists steroids in Schedule **1** Part 2 of the Drugs Misuse Regulation. FAQ rich results no longer show in Google, so the FAQPage markup is harmless but buys nothing.

**Before publishing more.** WADA publishes a new Prohibited List each autumn and the Poisons Standard is reissued; the SARMs and law articles name the 2026 instruments and should be re-checked and their `updated` date set when those change. Photographs are Pexels (free licence), credited under each lead image. `SITE.url` comes from `NEXT_PUBLIC_SITE_URL`, else Vercel's production domain — set it when a custom domain exists, before submitting the sitemap to Search Console, or every canonical link points at `*.vercel.app`.

The announcement bar setting still reads "Certificates of analysis now published with every batch", which the build does not do and which the certificate article now teaches readers to check. It is an admin setting (Email screen), not code.

## Live chat

**Chatwoot replaces the Telegram bubble (16 December 2026, the owner's request: "it should be a
live chat, replace the telegram chat bubble").** [components/chat/chatwoot-widget.tsx](components/chat/chatwoot-widget.tsx)
is mounted in the storefront layout in TelegramWidget's place (bottom right; WhatsApp stays bottom
left). People answer it from Chatwoot's inbox or phone app; there is no bot. The button is ours
(`hideMessageBubble`), so it keeps `data-float-widget` and sits above the tab bar and buy bar.
Chatwoot's script loads only when the button is pressed, or on page load for a browser holding
Chatwoot's `cw_conversation` cookie (so replies reach a returning chatter): nothing calls our
server, and crawlers never create Chatwoot contacts. The website token (`CHATWOOT_WEBSITE_TOKEN`,
public by design, not the API key) is a constant in that file; while it is empty, or if
Chatwoot's script fails to load, the Telegram button shows instead. The translated pages set the
chat's language. The privacy page names Chatwoot. Telegram stays on the payment pages, checkout
and emails.

**The message card (17 December 2026, the owner's request to make the chat noticeable).** A small
card from the shop rises above the chat button (bull, "MrsAnabolics", the message, Reply, X) with
a "1" on the button. Wording is the owner's: "Questions about a product, an order, payment or
delivery? Message us." everywhere (translated on /es /fr /de /it), and "Need help paying with
Bitcoin, Cash App or other modes? We'll walk you through it." on /checkout and the payment page. It shows 25
seconds into the visit or halfway down a product page; once a visit; X keeps it away 3 days; never
for a browser that has chatted. It never opens the chat by itself and invents no agent or
"typing…". It waits while any `role="dialog"` is open (popups, cart, search) and 10 s after, and
until a minute in when the promotion, restock or exit popup already had the visit
(`popupSlotOwner`). The other way round, `chatInTheWay()` in popup-slot.ts keeps the restock and
exit popups off the card, off an open chat window, and for 20 s after the card closes.
**The payment page** (outside the storefront layout) mounts the chat itself, with the card after
two minutes and only for a NEW order with no payment detected.

**The in-house chat below is not mounted any more.** At the owner's direction the storefront layout renders
[components/chat/telegram-widget.tsx](components/chat/telegram-widget.tsx) (bottom right, links
`https://t.me/mrsanabolics`) and [components/chat/whatsapp-widget.tsx](components/chat/whatsapp-widget.tsx)
(bottom left) instead. The chat code, its routes and `/admin/chat` remain and still work if the
widget is mounted again; what follows describes it as built.

On 12 December 2026 an iMessage-style text-message button (`sms:` to +1 (678) 744-5868)
replaced the Telegram one, with "Text us" on the payment pages, and **was rolled back the same
day at the owner's request** (commit c3088ea, reverted; the /faq support answer in the database
was put back too). Telegram is the messaging button; do not bring the text button back unasked.

A chat button sat on every storefront page ([components/chat/chat-widget.tsx](components/chat/chat-widget.tsx), mounted in the storefront layout behind the `chat_enabled` setting). It opens **empty**: no greeting, no suggested questions. Two modes, always visible and switchable: **Agent** (indigo) answers at once; **Support** (verdigris) goes to `/admin/chat`, where a person replies. Visitor bubbles are `bg-ink`, agent `bg-paper-sunk`, staff tinted verdigris with a border; all carry a time.

**A visitor is a token.** `/api/chat/visitor/message` sets `mra_chat`, a random 256-bit value, httpOnly and scoped to `/api/chat`; only its SHA-256 is stored (`ChatConversation.tokenHash`). The conversation is reachable only through that cookie — there is no id in any visitor URL. A browser that never wrote has no cookie, and its polls never touch the database.

**Polling, not sockets**, because Vercel functions cannot hold one open. The open widget asks `GET /api/chat/visitor/messages?after=<last createdAt>` every 2s while the tab is visible (`gte`, deduped by id); closed, every 20s and only for a browser that has chatted. The admin inbox polls the open thread every 3s and the list every 8s, both paused when the tab is hidden. `lastVisitorAt` vs `staffReadAt` is what "unread" means.

**Status is who acts next:** AGENT (only the bot so far), OPEN (waiting on a person — the menu bubble counts these), ANSWERED, CLOSED. Writing to Support always sets OPEN; writing to the agent never pulls a thread a person is handling back to AGENT. Messages are append-only. Staff replies store `staffEmail`, but the visitor's DTO never carries it — they see "Support".

**Chat support is staff-only.** All customer inquiries go directly to the support team. No AI agent responses. Staff review and respond to all messages through the admin dashboard.

**Leaving an address is not consent.** `/api/chat/visitor/details` upserts a Contact (`firstSource: live chat`), records `CHAT_STARTED` once, joins the analytics visitor — and has no path to `Subscriber`. It answers the same for known and unknown addresses. All three visitor routes rate-limit per IP (in memory, per instance; Agent replies more tightly, since they can call a paid API) and carry a `website` honeypot that answers like a success.

**Chat actions do not `revalidatePath`.** The inbox refreshes itself and the page is force-dynamic; revalidating made every Send re-render the whole admin layout — eight pooled reads — before answering, and the button sat on "Sending…" long after the reply was saved. `replyToChatAction` returns the saved message so the inbox shows it without another fetch.

```bash
BASE=http://localhost:3210 node --env-file=.env .impeccable/chat-e2e.mjs
```

It asserts the cookie flags, that another browser sees nothing, the fixed refusals, the honeypot, that leaving an address writes no Subscriber, and that a reply sent through the real admin reaches the visitor's poll without the admin's address. Two traps it fell into: a page-wide `getByText` for the reply matched the **draft still in the textarea** (React writes a controlled textarea's value into its text content), so look inside the thread's live region; and from a development machine a Neon round trip is ~1.9s, so a reply can take ten seconds locally that takes a fraction of one on Vercel.

## The home page is a selection, not the shop

Three sections rendered their **entire** filtered set, which was invisible at twelve fixture
products and became a thirty-five-screen page once the real catalogue arrived: 42 best sellers,
39 deals and 41 manufacturers, together 63% of the page. Each is capped now, with a link through
to the full list — `ProductsSection` takes a `limit` (8, which fills whole rows at every column
count), `PopularBrands` shows 8, `WeeklyDeals` shows a lead plus 6.

The counts in the copy stay TRUE while the display is capped. "39 compounds marked down" above six
of them, with "Everything on offer" beside it, is the honest pairing.

| | before | after |
|---|---|---|
| mobile (390px) | 29,504px — 35 screens | 15,559px — 18.4 |
| desktop (1440px) | 21,420px — 22.5 screens | 11,265px — 11.9 |

**Category tiles and the two doors show real stock, not marbling.** Six abstract swirls labelled
"Injectables" answered no question a shopper has. Each tile is four photographs sampled EVENLY
across its category — products are ordered by group, so the first four in "Injectables" are four
vials of one compound and photograph as one product repeated. Photographs sit *above* the copy,
never behind it: text over a picture is the easiest way to lose a paragraph.

## The hero's right-hand column is the promotion

The hero's right column was a live marbling bath the visitor could comb, with a small card in its
corner showing `products[0]` — whichever product sorted first, for no stated reason, and a crash on
an empty catalogue. At the owner's direction the column is now the offer itself:
[components/home/hero-offer.tsx](components/home/hero-offer.tsx) is a full-height panel with the
product photograph at a size that sells it, the price and the saving, stock, **Add to cart**, and a
link through. It sits flush on the plain paper: the owner had the marbling removed from the hero
entirely, first the combable bath and then the band of it left framing the panel. With nothing
behind it the panel carries no border or shadow — the hero's own rules divide it from the headline
(a top rule below `lg`, the headline column's right rule from `lg`) — and its side padding matches
the headline column's gutters (`px-4 sm:px-6 lg:px-10`) so both halves sit on one grid. The
category pigment survives as the hairline along the top of the offer, as on every product card.

The photograph is `mix-blend-multiply` in the light theme. The pack shots are photographed on
white, and at hero size the white read as a rectangle pasted inside the warmer paper box; multiply
turns white into the paper so the pack sits on the sheet. It is `dark:mix-blend-normal`, because
multiplying onto a dark ground sinks the photo into it, and it is applied to photographs only — a
drawn plate carries its own ground colour. Any new surface showing pack shots large should do the
same; at thumbnail size the rectangle is not noticeable and product cards leave it alone.

Below `lg` the panel sizes to its content with a fixed 5:4 photograph. From `lg` the column has a
real height and the photograph grows into whatever the text leaves — `flex-1` and `aspect-auto`
only arrive at that breakpoint, because `flex: 1 1 0%` in a column of indefinite height can collapse
the box it is meant to size, and a percentage `h-full` does not resolve against a parent that only
has a `min-height`.

Both of its inputs are things an administrator controls rather than things this file decides:

- **Deals.** Products flagged `isDeal` whose compare-at price is above the price, ordered by the
  share of the price saved, capped at six, chosen in `app/(storefront)/page.tsx`. A product
  flagged "on offer" with no real markdown is left out: an "On offer" badge over a price that
  never changed is a claim with nothing under it. With no deals at all, the card shows a real
  product with no offer framing.
- **A code**, from the `hero_promo_code` setting (Settings → Commerce). `advertisedDiscount()` in
  [lib/discounts/index.ts](lib/discounts/index.ts) takes a *named* code and never chooses one:
  "show whichever codes are active" would publish codes handed out privately to one customer on
  the busiest page of the site. It applies the checkout's own rules minus the basket, so a
  paused, not-yet-started, expired or used-up code is not advertised — and it states every
  condition the till will enforce (minimum spend, category) beside the headline.

**Where it lives now, and what it rotates.** It is no longer in the hero's right column: it sits in
its own "Featured Offer" section under the hero (`app/(storefront)/page.tsx`). Because the
reference prices are switched off (below), no product qualifies as a real offer, so the card rotates
through `featured` instead — up to six in-stock, photographed products flagged as deals, then best
sellers — framed as featured products with no "was" price and no percentage. Staff choose what it
shows by flagging deals in the admin.

**It advances on its own every six seconds, at the owner's request** — the one exception to "there
is no motion". To satisfy WCAG 2.2.2 it pauses on hover, on keyboard focus and in a hidden tab, has a
pause/play button, starts paused for reduced-motion users, and restarts its count after a manual
step. It follows the WAI-ARIA carousel pattern: a labelled region with `aria-roledescription="carousel"`, each slide
announced as "2 of 6", previous/next buttons *and* the arrow keys, and a polite live region on the
counter. The panel is not one big link: it holds buttons, and a button inside an `<a>` is invalid
HTML that also navigates on every press. The photograph is a second link to the product, taken out
of the tab order so a keyboard user meets one link per product, not two.

"Third-party assayed" is gone from it — the catalogue holds no assay for these products. The home
page also passes `ProductSummary`, not `Product`, into its client components now; the full records
put long copy, FAQs and reviews for 81 products into the payload, and the HTML fell from 1.28 MB
to 928 KB when they came out.

**Since 29 November 2026 they are ON again, for the $5 markdown** (see "Current state"): every
compare-at price is now the price the product was selling at. What follows explains why they
were off, and still applies to any future reference price.

**The reference ("was") prices were switched off.** The selling prices are real; the compare-at
prices are not — the seed set each group's third listing 15% above its price, and nobody was
charged that figure. [lib/pricing.ts](lib/pricing.ts) gates every storefront read of a compare-at
price through `referencePrice()`, which returns nothing while `SHOW_REFERENCE_PRICES` is false, so
there is no strikethrough, discount badge, "save" line, markdown banner or countdown, and the hero
falls back to a product with no offer framing. Turn it on only once the reference prices are
prices that were actually charged (under EU Omnibus rules, the lowest in the preceding 30 days).

```bash
BASE=http://localhost:3210 node --env-file=.env .impeccable/hero-offer-e2e.mjs
```

It names a probe code, confirms it is advertised with its minimum spend, then pauses it and uses it
up and confirms it disappears each time — polling, because the page and the settings are both
cached for 60 seconds. Two things it learned the hard way:

- **A disappearance check that runs after the appearance failed passes for free.** An early run
  reported "a paused code stops being advertised" as a PASS when the code had never appeared. The
  dependent checks are now skipped and counted as failures if the first one fails.
- **Cleanup that swallows its errors plants test data in production.** The database dropped out
  mid-run, the probe's delete failed inside `.catch(() => {})`, and every later run read the leftover
  as "the setting somebody had before" and restored it. Cleanup now retries, reports failure loudly,
  refuses to restore a value it wrote itself, and sweeps earlier probes by their own marker.

It also distinguishes a broken rule from a server that cannot regenerate the page: a page that
answers `x-nextjs-cache: STALE` throughout is a server that cannot reach the database, and the suite
says INCONCLUSIVE rather than blaming the card.

## The promotion: popup, strip and home band

Built 31 December 2026 at the owner's request, after a competitor's Christmas popup ("same
concept, our own style"), for the NEWYEAR20 sale. Three pieces show the code named in
`hero_promo_code`, under the name in **`hero_promo_title`** (Settings → Commerce → "Promotion
name"; blank reads "Special offer"):

- **The popup** ([promo-popup.tsx](components/marketing/promo-popup.tsx)): a night sheet of
  marbling (`FESTIVE_PIGMENTS`: lamp black ground, saffron, madder) with three pack shots on white
  tiles, the name, the big figure, a countdown, the code with Copy, "Shop the sale" and every
  condition. **It comes back** (the owner's rule, 31 December 2026): 1.5 s into a visit, then 2
  minutes after every close (✕, No thanks, backdrop, Escape), across pages and page loads, and
  never again on that device after the 3rd close for that code (localStorage
  `mranabolics-promo-closes:<code>`). "Shop the sale" or Copy is not a close: it stops the popup
  for the rest of that visit. It waits while another dialog, an open chat window or a focused
  field is in the way (it does open over the chat card, which would otherwise block it all visit), never opens on checkout/auth/account, and takes the popup slot from the restock and
  exit popups (`takePopupSlot` in popup-slot.ts).
- **The strip** ([promo-strip.tsx](components/marketing/promo-strip.tsx)) above the header on
  every storefront page, with the time left. While it shows, the Friday 5% banner does not
  (the checkout takes one discount per order, so announcing both would promise a stack).
- **The home band** ([promo-band.tsx](components/home/promo-band.tsx)) under the hero.

The shared pieces are in [promo-pieces.tsx](components/marketing/promo-pieces.tsx); the pack
shots come from `promoShowcase()` ([lib/catalogue/promo-showcase.ts](lib/catalogue/promo-showcase.ts)):
best sellers from injectables and orals, one per compound, photographed, in stock, none of the
marketing exclusions. The layout reads the catalogue for them only while a code is advertised.

**The Christmas hat** (1 January 2027, the owner's request): the big figure ("20%") in the popup
and the home band wears a Santa hat tipped to one side, drawn as SVG in
[santa-hat.tsx](components/marketing/santa-hat.tsx) (madder body, white fur, still). It shows
only for a code that ENDS between 1 December and 10 January (`festiveEnd` in promo-pieces.tsx),
judged from the code's end date rather than today's, so a later sale never inherits it and the
server and browser always agree.

**The countdown is honest only because the end is real.** It counts to the code's own `endsAt`,
which the checkout enforces, and all three pieces vanish in the visitor's browser at that
second whatever the cached page says. It shows only for a code ending within 14 days
(`COUNTDOWN_WINDOW_MS`). Never point it at a date nothing enforces (compare the payment page's
clock, which is worded as a request because nothing happens at zero). The end is stated as
"Monday 4 January, 11:59pm PT": `formatEnd` names the US zone where the code ends at 11:59pm.

Advertising a code makes it public: until the strip, NEWYEAR20 had gone only to subscribers. On a
dev server `PREVIEW_PROMO_CODE` / `PREVIEW_PROMO_TITLE` override the two settings, so the pieces
can be previewed without touching the live settings. Everything is English on /es /fr /de /it too.

## Measuring a page, and the traps under it

`.impeccable/shoot.mjs` cannot capture the home page — it waits for `networkidle`, which never
arrives while the marbling canvases compose lazily and the visit tracker posts. `shoot-lazy.mjs`
scrolls the page to settle every lazy canvas and captures without that wait.

`.impeccable/measure-sections.mjs` reports section heights, shares and horizontal overflow,
because a 29,000px screenshot is unreadable as evidence — you cannot see a proportion problem by
scrolling a picture of a scroll.

**It refuses to measure a dev server or a page whose CSS is not applying**, and that guard is
there because both produced convincing nonsense:

- a dev server emits `/_next/static/css/app/layout.css?v=…` rather than a hashed file, and its
  chunk output can be stale after an interrupted build — which collapses every flex and grid, so
  the numbers look like a triumph because sections with no layout are short;
- the port may belong to an entirely different project.

**Never kill `next build` mid-compile.** A `pkill` on a running build poisons `.next/cache`; the
next build then reports "compiled successfully" and silently emits **stale chunks**. Several
rounds of measurement went into a page that did not contain the changes being measured. If a build
must be stopped, `rm -rf .next` before the next one.

**The build needs Google Fonts reachable.** `next/font` fetches Familjen Grotesk, Archivo and
JetBrains Mono at build time and a socket hang-up is fatal — `Failed to compile`, not a fallback.
The dev server degrades to a system font instead, so this only bites in `build`.

## Auth / Supabase status

`@supabase/supabase-js` is installed and `.env.local` declares `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` (both empty), but **no source file imports Supabase and nothing needs it**. Customer accounts are implemented directly against Postgres — see "Customer accounts" above. The dependency is dead weight: remove it rather than wiring it, unless something genuinely calls for Supabase.

`/checkout` is still a UI shell where payment is concerned, and says so at the point of entry. `/auth` and `/account` are no longer shells. Keep that distinction honest: a notice comes off only when the flow behind it actually works.

## Payments and checkout, as built

**The storefront checkout creates real orders.** `/checkout` posts to `submitCheckout` in
[app/checkout/checkout-actions.ts](app/checkout/checkout-actions.ts), which upserts the Contact and
calls `createOrder` in [lib/orders/orders.ts](lib/orders/orders.ts) — the same path the admin's
"new order" uses. **The browser sends no money figure.** It sends product ids, quantities, the
address, the country, the chosen shipping method name, a discount code and the payment method; the
server prices the lines from the database, quotes shipping with `quoteDelivery` for that country
and refuses a method the zone does not offer, re-evaluates the code, and stores the totals.

- **Minimum order: $100**, from [lib/orders/minimum.ts](lib/orders/minimum.ts), measured on the
  **total paid** — goods − discount + shipping. Checked in `createOrder`.
- **There is no tax line.** The 8% placeholder was removed.
- **No apartment line and no postal code** since 13 November 2026 (the owner's decision): one
  `street-address` field and the city. The columns stay; new orders store `shipLine2` null and
  `shipPostcode` '' (NOT NULL), and every address display goes through `addressLines()` in
  [lib/orders/address.ts](lib/orders/address.ts) so empty parts drop out. The admin's Record
  Order form keeps a postcode field, optional.
- **Autofill and the saved draft.** Every customer form carries real `autocomplete` tokens, and
  the checkout's address step is a real `<form>` so browsers offer to save the address. The
  country field accepts a name from autofill and turns it into the code
  ([lib/checkout/country-input.ts](lib/checkout/country-input.ts)); it used to be `maxLength=2`,
  which cut "United Kingdom" to "UN". What a shopper typed is kept in localStorage under
  `mranabolics-checkout` ([lib/checkout/draft.ts](lib/checkout/draft.ts)): contact, address,
  delivery and payment choice, never prices, codes or the marketing box. It survives an order
  and is cleared on sign-out. Honeypots are named `website`, never `company`, because browsers
  autofill a Company field from a saved address and would trip the trap.
- **Methods** come from the PaymentMethod table, ordered crypto (0), bank transfer (1), Cash App
  as Bitcoin (1), Cash App by $Cashtag (2); checkout preselects the first listed. Since
  December 2026 only crypto and Cash App as Bitcoin are enabled.
- **Cash App, as Bitcoin** (`cashapp_bitcoin`, the owner's request of 14 December 2026; code in
  [lib/checkout/cashapp-bitcoin.ts](lib/checkout/cashapp-bitcoin.ts)). Shown as "Cash App". The
  customer buys Bitcoin in Cash App and sends it to the order's NOWPayments address, so it is a
  BTC crypto order in every respect: same route (`/api/crypto/checkout` with `via: 'cashapp'`,
  refused unless the row is enabled and the coin is BTC, because Cash App cannot send
  Ethereum), same notes, webhook, reminders and automatic confirmation. The route adds the order
  event "Paying with Cash App (Bitcoin).", which makes the payment page show Cash App's own
  steps and the amount in sats; the shop's "New Order" alert says "Cash App (Bitcoin)". The
  checkout panel's four steps tell the customer to buy the total plus $15
  (`CASHAPP_BUY_EXTRA`) and to choose Priority. The steps follow Cash App's help pages as read
  that day (Money tab → Bitcoin → Buy / Send; Priority about 10 minutes for a small fee;
  Standard free, up to 24 hours, minimum 0.001 BTC; identity check first time). If Cash App
  changes its screens, change both halves (payment-methods.tsx and
  payment-confirmation-client.tsx). The old `cashapp` row below is untouched and off.
- **Bank transfer is manual.** The order is recorded and staff email the payment details;
  nothing is collected online.
- **Cash App is paid to a $Cashtag, with a screenshot as evidence** (owner's direction,
  8 November 2026). The tag and the name the account shows are the `cashapp` row's
  `walletAddress`/`accountName`, set in the database — deliberately not editable in the admin.
  Checkout's Cash App panel shows the tag (Copy button) and the amount; **Proceed to payment**
  opens `/checkout/payment-confirmation?order=<ref>&t=<token>`, which shows the tag, the exact
  total, the reference for the "For" note, the 60-minute countdown and the upload box
  ([cash-app-payment.tsx](components/checkout/cash-app-payment.tsx)). No email is sent until the
  order is confirmed (see "Paying: Proceed to payment…" below).
  - The token is an HMAC of the reference with `AUTH_SECRET` ([lib/checkout/cashapp.ts](lib/checkout/cashapp.ts)),
    stored nowhere; the reference alone cannot upload. Rotating `AUTH_SECRET` breaks every
    outstanding upload link (and signs everyone out).
  - [app/api/orders/[reference]/payment-proof/route.ts](app/api/orders/[reference]/payment-proof/route.ts)
    takes images only (≤ 4 MB — Vercel refuses bodies over 4.5 MB, so the browser shrinks bigger
    ones to a 2000px JPEG), Cash App orders only, at most 5 per order, rate limited per IP. It
    uploads to Cloudinary as an **authenticated** asset under `mranabolics/payment-proofs/`, which
    has no public URL: only `signedImageUrl()` opens it, and only the admin order screen builds
    one. It writes a `PaymentProof` row (its own table, so `orders` still has no payment column)
    and an order event, reads the picture (lib/checkout/screenshot-check.ts) and emails the shop's
    alert address (support@mrsanabolics.com; see "Email, as built") "Cash App screenshot - <ref>".
  - A screenshot that shows our name or tag and the exact amount confirms the order
    automatically (see "Paying: Proceed to payment…"); otherwise staff check Cash App and set
    Confirmed. The admin order screen shows the screenshots first, with the sentence that a
    screenshot is the customer's claim.
    The orders list marks rows that have one. With no tag on the row, Cash App falls back to the
    old "details by email" behaviour.

**Crypto is connected through NOWPayments** (BTC and ETH only — USDT was removed because a coin on
the wrong network is lost). The flow:

1. [app/api/crypto/checkout/route.ts](app/api/crypto/checkout/route.ts) calls `submitCheckout`
   first, reads the stored order total, and only then calls `createPayment`
   ([lib/crypto/nowpayments.ts](lib/crypto/nowpayments.ts), `POST /v1/payment`) for that total,
   with `order_id` = the order reference and `ipn_callback_url` = `${SITE.url}/api/webhooks/nowpayments`
   (`SITE.url` is the `www` host; NOWPayments does not follow redirects).
2. The payment id is written to `Order.notes` as `Crypto payment - BTC | Payment ID: 123…`. The
   payment page and the webhook both parse that exact format — change it in all three places or none.
3. The customer pays on **our** page, `/checkout/payment-confirmation?order=<ref>`
   ([page](app/checkout/payment-confirmation/page.tsx) + [client](components/checkout/payment-confirmation-client.tsx)):
   amount, coin, address, polling `/api/orders/<ref>/status` every 5s. When the order turns
   CONFIRMED the page itself becomes "Payment received". There is **no `/checkout/success` or
   `/cancelled` page** — an earlier version redirected a paying customer to a 404.
4. [app/api/webhooks/nowpayments/route.ts](app/api/webhooks/nowpayments/route.ts) verifies
   `x-nowpayments-sig` with [lib/crypto/webhook-verify.ts](lib/crypto/webhook-verify.ts):
   HMAC-SHA512 of the JSON **with keys sorted recursively**, constant-time compare. Hashing only
   the raw body rejected genuine IPNs. It marks CONFIRMED only on `finished`, only when the IPN's
   `payment_id` and `price_amount` match the order, sends the "Order Confirmed" email once, and
   cancels on `failed`/`expired`. `confirming`/`confirmed`/`sending`/`partially_paid` change nothing.

`/api/crypto/payment-status/<id>` answers only with `?order=<ref>` naming the order that owns the
payment, and returns only amount, coin, address and status. The payment page passes the browser
only the order's status and total — never the contact.

Env: `NOWPAYMENTS_API_KEY`, `NOWPAYMENTS_IPN_SECRET` (in `.env` and Vercel; read at request time,
never at module load, or the build fails without them). NOWPayments' `/v1/balance` answers only
from IP addresses allow-listed in its dashboard; payment creation and status do not, which is why
the Vercel functions work without a fixed IP. Do not extend the allow-list to all endpoints.

To test a webhook against the live site without touching an order, sign a payload with the IPN
secret for a made-up `order_id`: a 200 means the secret matches, a 401 means it does not.

## Paying: "Proceed to payment", a 60-minute countdown, and email only once paid

Rebuilt 18 November 2026 at the owner's direction. Three rules hold it together.

**1. Checkout opens the payment, it does not "place an order".** The payment step lists the
methods as selectors (crypto with a BTC/ETH choice, Cash App, bank transfer if enabled) and one
button, **Proceed to payment**. It creates the order and opens the payment page for the chosen
method: crypto through `/api/crypto/checkout` (which also creates the NOWPayments address), Cash
App through `submitCheckout`, then `/checkout/payment-confirmation?order=…&t=<upload token>`.
Bank transfer has no payment page and still ends on the "Order placed" screen.

**2. Every payment page counts down 60 minutes, as a nudge; nothing is cancelled at zero.** The
owner's decision on 19 November 2026, after a day of 90 and then 30 minutes with automatic
cancellation, which was removed: the clock is "just a sign the user knows he's under timing".
Because nothing happens at zero, the clock is worded as a request and never claims a consequence:
"Please pay within 59m 59s", then "Please complete your payment now", with the amount, the address
or $Cashtag, and the upload all still on the page. Do not reword it as "Time left to pay" or
"expires" while nothing enforces it; a countdown to a consequence that never comes is fake urgency.
- The deadline is written as an order event when the order is created: "Payment due by …" in
  `summary`, the ISO date in `detail`. It is an event because `Order` has no payment columns. The
  constants live in [lib/orders/payment-deadline.ts](lib/orders/payment-deadline.ts), and the
  countdown is [payment-countdown.tsx](components/checkout/payment-countdown.tsx) with `soft`:
  just the clock (minutes and seconds, red for the last five), with no sentence under it, at the
  owner's request. The checkout panels do not mention the time either.
- What does expire is real and separate. NOWPayments expires an unpaid crypto payment 7 days
  after creating it, and its webhook cancels the order then (from NEW only). An old crypto order
  (no deadline event) counts down to that expiry *without* `soft` ("Time left to pay"), and its
  page hides the address once it is dead. A Cash App order is never cancelled automatically.
- The webhook still records `CRYPTO_DETECTED_EVENT` on `confirming`/`confirmed`/`sending`/
  `partially_paid`, so the page swaps the clock for "Payment detected".
- `UNPAID_CANCEL_EVENT` was written only while orders were cancelled for time. None were. The
  payment page and the screenshot route still honour it, for safety.

**3. The customer's first email is the confirmation, sent once paid.** A storefront order sends
the customer nothing when it is created; an order typed in by staff still gets "Order Received".
`sendPaidConfirmationOnce()` in [lib/orders/orders.ts](lib/orders/orders.ts) sends "Order
Confirmed" at most once per order. It is guarded by the "Order confirmation emailed." event and
runs from `setOrderStatus(…, 'CONFIRMED')`, whoever confirms:
- **Crypto:** the NOWPayments webhook on `finished`, from NEW or a time-out cancel only. It also
  emails support@ "Paid - <ref> - crypto".
- **Cash App:** the screenshot check on upload. [lib/checkout/screenshot-check.ts](lib/checkout/screenshot-check.ts)
  reads the picture with tesseract.js on our own server, as it is and inverted for dark mode. It
  passes only if the picture shows **our account name (every word, one-letter OCR slack) or our
  $Cashtag, AND the order's exact dollar amount**, with none of failed / declined / cancelled /
  refunded / pending / request. The same picture sent for two orders fails, detected by SHA-256 in
  the event detail. Passing confirms the order and emails the customer. Either way support@ gets
  "Cash App screenshot - <ref> - confirmed automatically / check needed" with the findings. **A
  screenshot can be edited, and Cash App gives a personal account no API to verify a payment**,
  so every automatic confirmation tells staff to check the Cash App balance before shipping.
- **Staff** setting Confirmed in the admin also send the full confirmation now, instead of the
  bare status email.

tesseract.js must stay out of webpack: it starts a worker thread from a file path and loads
WebAssembly. That is why `next.config.js` lists it in `serverComponentsExternalPackages` and
adds its `.wasm` files to the upload route's trace in a `postbuild` step
([scripts/trace-ocr-engine.mjs](scripts/trace-ocr-engine.mjs)). `outputFileTracingIncludes` was
tried first and silently did nothing: Next 13.5 applies it to pages-router routes only, and the
first live check failed with `ENOENT … tesseract-core-simd.wasm`. The reader runs in
**sparse-text** page mode (`PSM.SPARSE_TEXT`). In tesseract.js's default single-block mode it read
every line of a receipt except the huge amount at the top, so no screenshot could pass; the live
`pay-e2e.mjs` run caught it, and passes all 15 checks since (20 November 2026). The English language
data (about 2 MB) downloads from jsdelivr on a cold start and is cached in the function's tmp
directory. A real screenshot reads in about 10 seconds locally, so the route has `maxDuration` 60
and a 40-second reading limit; a picture it cannot read fails safe and waits for a person.

The "New Order" alert to support@ now says "(awaiting payment)", because orders are created when
the payment page opens. WhatsApp and Telegram are buttons on every payment page and on the "Order
placed" screen (`WhatsAppButton` in [payment-help.tsx](components/checkout/payment-help.tsx)).

## Track your order (`/track-order`)

Built 4 December 2026 at the owner's request, after the tracking page of his other store
(mushytrip), in this store's design. Anyone with an order number and the email it was placed with
can see where the order is, without an account.

- **The page is static** (weekly, like the storefront); the order is fetched only when the button
  is pressed, by `POST /api/orders/track` ([route](app/api/orders/track/route.ts)) →
  `findTrackedOrder` in [lib/orders/tracking.ts](lib/orders/tracking.ts). No polling and nothing
  on load, so it is not a background server call. The email is never put in a URL (mushytrip's
  `?email=` would leak into history, logs and referrers); `?order=MRA-…` only prefills the number,
  read from `location` after load, and the email is prefilled from the checkout's saved draft.
- **Both halves must match, and a miss never says which half was wrong.** Rate limited per IP
  (12 per 10 minutes, in memory) with the `website` honeypot. The number is forgiving:
  `normaliseReference` accepts lower case, spaces and a missing `MRA-`.
- **What it shows is a reduced view** (`TrackedOrder` in [lib/orders/track.ts](lib/orders/track.ts)):
  status line Placed → Payment confirmed → Packed → Shipped → Delivered with dates (`confirmedAt`,
  `shippedAt`, and the first "Status moved … to Packed./Delivered." event, since those two have no
  column), the lines with product photos, the totals, city and country only (never street, name or
  phone), the payment method, and the discount as an amount (never the code). Notes, events and
  payment ids/addresses are never sent. A NEW order gets a button to its own payment page (crypto
  until NOWPayments' 7-day expiry; Cash App with its upload token), and its wording follows
  `CRYPTO_DETECTED_EVENT` and uploaded screenshots.
- **The wording depends on emails that exist:** CONFIRMED and PACKED say "you will get an email when
  it ships" (setOrderStatus emails on SHIPPED), SHIPPED says the tracking number comes by email.
  There is still **no tracking-number field** on Order; if one is added, show it here.
- Linked from the footer's Account column (`trackOrder` in all five dictionaries), the search
  dialog's help pages, the "Order placed" screen (where it replaced "Your orders", which sent
  account-less buyers to a sign-in form), and both payment pages once paid. The order emails do
  not link to it yet: changing them needs the owner's test-first approval.
- Testing locally: `next dev` cannot start inside the OneDrive folder (`EINVAL readlink` on
  `.next`); run it from a worktree outside OneDrive.

## Email, as built

Mail is sent through the Resend REST API ([lib/email/resend.ts](lib/email/resend.ts)) from
`orders@mrsanabolics.com` with `reply_to` `support@mrsanabolics.com`. `sendOrderConfirmation`
renders one template ([lib/email/templates.ts](lib/email/templates.ts)) with Subtotal, Discount,
Shipping and Total rows — "Order Confirmed" when paid (a storefront customer's first email, sent
once by `sendPaidConfirmationOnce`), "Order Received" only for orders staff record by hand — and
is the only order email; an older duplicate template in the webhook was deleted. Campaigns and newsletters
have been sent by script through the same API, test to the owner first.

**The shop's own alerts go to support@mrsanabolics.com** (since 10 November 2026): "New Order -
<ref>" and "Cash App screenshot - <ref>". The address is the `ADMIN_EMAIL` **constant** in
[lib/email/resend.ts](lib/email/resend.ts), which is not the `ADMIN_EMAIL` environment variable
(the admin sign-in the harnesses use). It used to be a Gmail address that Resend suppressed, so
every alert showed `last_event: suppressed` and nobody received one. support@ is a Hostinger
mailbox (MX `mx1`/`mx2.hostinger.com`); a test from `orders@` showed `delivered`. If alerts stop
arriving, check `GET https://api.resend.com/emails/<id>` for `suppressed` or `bounced` first.

**Fixed 21–22 November 2026** (it was the known bug here): `lib/email/campaigns.ts` gave every
recipient the first subscriber's unsubscribe token, sent all at once, and marked the campaign SENT
whatever Resend said. It now sends through the automation's sender (each subscriber's own token,
one-click unsubscribe, consent re-checked, postal address required, about two a second) and is
marked SENT only when nobody is left. The old `sendNewsletterCampaign`, `sendWelcomeEmail2/3` and
`sendBasketReminderEmail` in resend.ts were deleted. Nothing in the admin calls `sendCampaign`; a
one-off campaign is still sent by script, test first, on the owner's word. Two more fixed the same
week: the welcome sequence no longer counts an email Resend refused as sent, and the
`email_footer` default no longer says "mranabolics.example.com".

**End-of-year campaign, 29 December 2026** (the owner's request and approval after five tests to
his Gmail): code **NEWYEAR20**, 20% off, active from 29 December until 07:59:59 UTC on 5 January
2027 (the end of 4 January, Pacific), no minimum of its own (the $100 shop minimum holds), one
discount per order, so it beats Friday 5% on 1 January. Sent to all 34 SUBSCRIBED subscribers
(owner and Jeffrey Watson excluded) through `sendAutomatedEmail`, key `eoy2026:<subscriberId>`, in
five versions chosen from what each had done: unpaid order (5), basket left at checkout (6), past
customer (4), enquiry (2), everyone else (17). The product picks were the most-viewed injectables
and orals of the previous 60 days, with marketing exclusions applied. 33 delivered, 1 suppressed by
Resend. The owner also asked for non-subscribers who left a basket, did not pay or sent an
enquiry (12 people); they were **not** mailed, because Resend's Acceptable Use Policy allows
marketing only to recipients who opted in (stricter than CAN-SPAM, and abandoned-basket mail is
named) and a suspended Resend account would also stop order confirmations. Script: scratchpad
`eoy/eoy-campaign.ts` that day (modes plan, code, test, send).

Several sections below ("Customer accounts", the CRM's enquiries, "Campaigns and Messages") still
say this build sends no email; that was true when they were written.

## Automation

Built 20–27 November 2026, the Friday 5% email on 11 December. Six jobs send email on their own, each **off until the owner
switches it on** at **Admin → Automation** (`/admin/automation`). Code: [lib/automation/](lib/automation/)
(`jobs.ts` the list, `run.ts` the runner, `registry.ts` the daily run, `sender.ts` the one door
every automated email goes through, `templates.ts`, `template-tests.ts`, `jobs/*`) and
[lib/basket/reminders.ts](lib/basket/reminders.ts); one route, `app/api/cron/daily`; tables
`automation_runs` (run log), `automation_locks`, `email_logs` (all with RLS on).

**ONE daily timer** (the owner's decision, 27 November 2026, his one exception to "only payments
and the visit count call the server on their own"): `vercel.json` holds a single cron,
`/api/cron/daily` at `0 14 * * *`, which on Hobby fires anywhere between **15:00 and 16:00 Lagos
time** (14:00–15:00 UTC; Lagos has no daylight saving). It runs the jobs in `DAILY_ORDER` one
after another inside one function call (50 seconds of work, `maxDuration` 60): each job gets what
is left minus 12 seconds held back for its last send, a job with under 5 seconds left is logged
"no time left" and tomorrow's run picks its work up, and one job failing never stops the next.
`tests/automation.test.ts` fails if `vercel.json` gains a second cron. The cron is listed in
Vercel under **Schedules → Cron Jobs** (project `mranabolics`, team `og-2066` since the move of
24 November 2026) and runs only on the production deployment.

| Order | Job | On the timer | Sends | Kind | Switch |
|---|---|---|---|---|---|
| 1 | Unpaid order reminders | every day | up to 3 per order: the same day (from 2h), ≈2 days, ≈5 days ("the last") | transactional | `auto_unpaid_enabled` |
| 2 | Friday 5% email | Fridays (New York) | one per subscriber per Friday, only while Friday 5% is running; see below | marketing | `auto_friday_enabled` |
| 3 | Basket reminders | every day | up to 3 per basket on the same days; see "Saved baskets and basket reminders" | marketing | `basket_reminders_enabled` |
| 4 | Welcome emails 2 and 3 | every day (since 5 December 2026; it was Run now only) | email 2 at 3 days, 3 at 7 days after sign-up | marketing | `auto_welcome_enabled` |
| 5 | Waiting enquiries alert | every day, only while on | enquiries New/Open over 24h, to the report addresses; nothing if none | internal | `auto_enquiry_alert_enabled` |
| 6 | Weekly report | Saturdays (New York), only while on | people, orders, Friday 5%, enquiries, failed searches (none since search logging stopped), emails by type, jobs that failed or did not run | internal | `auto_weekly_report_enabled` |

**The owner's schedule of 5 December 2026**: three reminders for an unpaid order and three for a
basket, "the same day, then after two days, then the last one" about five days on; welcome 2 and
3 "automatic, I don't have to run it". "The same day" means the first daily run at least 2 hours
after the order or the checkout: with one timer at 15:00–16:00 Lagos, anything after about 13:00
Lagos gets its first email the next afternoon. Reminders are at least 20 hours apart (not 24:
Hobby fires anywhere in the hour). Nothing is sent about an order past 7 days or a basket past 14.

A switched-off reminder, Friday or welcome job (1–4) is still started and logged as SKIPPED
("switched off"), so the run log shows the timer fired; 5 and 6 are not started at all while off.

**The Friday 5% email** ([lib/automation/jobs/friday-offer.ts](lib/automation/jobs/friday-offer.ts),
template `fridayOfferEmail`), built 11 December 2026 when the owner asked for "our friday off
campaign emails". None had existed: Friday 5% was a checkout discount only, and the October
Black Friday emails were one-off campaigns. It sends nothing unless Friday 5% is running at that
moment (`friday_offer_enabled` and the window), so switching the offer off stops it too. It goes
to every SUBSCRIBED subscriber except one with an unpaid (NEW) order from the last 7 days, whose
unpaid reminders cover them. Someone with a basket left at the checkout in the last 14 days sees
it (with "Restore my basket" only when a basket reminder already made a working link; the job
never creates or moves one); everyone else sees four injectables or orals flagged deal or best
seller, a different four each week, one per compound. A first-time buyer who has not used
WELCOME15 gets a line saying it takes 15% off instead. It states no per-product Friday price and
no minimum: whether 5% applies depends on the whole order, and the "How it works" link goes to
the FAQ. It runs right after the unpaid reminders, so on Fridays a subscriber's basket reminder or
welcome email waits a day (one marketing email a day). Key `friday:<subscriberId>:<New York
date>`. Beyond about 35 subscribers one Friday run may stop at its time budget, and the lock
keeps the rest from getting it that week; that would need a second pass (Run now cannot, the day
is locked).

**Switches and approval.** Every switch defaults off; **Pause all automation** stops every job at
once. Switches, approvals and the pause are written only by the screen's own buttons: the generic
settings form refuses them (`SCREEN_ONLY_SETTING_KEYS`). Switching a customer job on records
`templateVersion(job)` (a hash of the template rendered with fixed sample data) as the approved
version; a template change changes the version and the job stops ("its template changed since it
was approved") until the owner gets a new test ("Send me a test" puts the version in the subject)
and switches it on again. The tests pin the versions he was sent as tests: `w-5a5947f4` (21 November 2026), the
three-reminder `u-fcb4fa85` and `b-1672fc9e` (6 December 2026), and the Friday email `f-aaa263ba`
(11 December 2026); update a pin only with a new test. The
first customer email of each real run is copied to `automation_copy_to` (the owner, unsubscribe
link disabled); script test runs make no copy. Alerts and the report go to `automation_report_to`:
support@ and the owner's Gmail, which Resend showed delivered (not suppressed) on 21 November.

**Marketing is blocked without a postal address** (CAN-SPAM), in three places: the switch refuses,
`blockedReason` stops a run, and the sender refuses each email. The address is entered at
**Admin → Email → Postal address** (the same setting as Settings → General). **It is set**: entered
in the admin on 24 November 2026 and kept exactly as typed there, at the owner's decision of
27 November. The one he first gave ("4517 Washington Ave. Manchester, Kentucky 39495") is not
real: ZIP 39495 is in Mississippi and the line is a stock design-template address. Never enter
it. Welcome email 1, sent at sign-up, is not on any switch (the owner chose on 24 November to keep
it running); it carries one-click unsubscribe and the postal address.

**What every run does** (`run.ts`): stop if paused, switched off, unapproved or (marketing) no
address, each recorded as a SKIPPED run; take the lock `<job>:<New York date>` so a duplicate
cron delivery or a second click does nothing; at most `automation_max_per_run` (40) emails, about
two a second (Resend allows ten), no new work after its time budget (40 seconds at most, less when
the daily run has less left), Resend timeout 10 seconds, so the run ends inside the 60-second
function limit; record counts and a note. A FAILED run releases its
lock. A run left RUNNING by a process that died is closed as FAILED ("Did not finish") after
15 minutes (`STALE_AFTER_MS`), its lock freed; the weekly report matches runs by their New York
day (not start time, because Hobby fires anywhere in the hour) and counts a dead run as failed.

**The sender** (`sender.ts`) guarantees, per email: marketing needs a SUBSCRIBED row at the moment
of sending, that subscriber's own unsubscribe token in the link, `List-Unsubscribe` (HTTPS only; a
`mailto` would send opt-outs to a mailbox nobody processes) with `List-Unsubscribe-Post: One-Click`
(the POST lands on `/api/unsubscribe`; a GET there shows the confirmation page), the postal address,
and at most one marketing email per person per 24 hours across all jobs. Every email has a unique
`email_logs.key` per person per message (`unpaid:<orderId>:1`…`:3`, `welcome:<subscriberId>:2`,
`basket:<basketId>`, `basket:<basketId>:2`, `:3`, `friday:<subscriberId>:<date>`), written BEFORE the send, so nothing goes twice. A refusal is FAILED, never
sent; only a later run retries it, three attempts at most. Resend's `Idempotency-Key` is the key
plus a hash of the content (a reused key with a different payload gets 409).

**Unpaid order reminders** are transactional (no consent, no address, no sales content, no
offer): storefront orders only (payment method in the notes, and no staff member on the "created"
event), still NEW, between 2 hours and 7 days old (older ones are left alone, the owner's
decision), not a Cash App order with a screenshot, not a crypto order with a detected payment, an
expired payment or no address; the order is read again just before sending. They cancel nothing.
Reminder 1 from 2 hours, 2 from 2 days, 3 ("the last reminder") from 5 days; each only after the
one before was really sent (decision B, 27 November 2026: never open with "the last reminder")
and at least 20 hours after it. An order whose second reminder went out under the old two-reminder
schedule (subject "Still waiting: …", which said it was the last) gets no third; no new subject
may start with "Still waiting:".
**Welcome 2 and 3**: emails that fell due before 21 November 2026 (the backlog, 21 people) are
skipped, as is anyone more than 7 days overdue; the step moves on only after Resend accepted.
**Excluded from every marketing email** (`excludedFromMarketing`): Cialis, Levitra, Actos, T3,
Aromasin and their generic names, and the sexual-health category.

**Checks**, from the repo root, `node --env-file=.env --conditions=react-server --import tsx
scripts/automation-check.ts <mode>`: `dry [job]` (counts only), `switches`, `cron` (the daily
route: 503 without `CRON_SECRET`, 401 with a wrong one), `daily` (the whole daily run, dry),
`twice` (the unpaid-order proof: a test order walked through simulated days 0–6, reminders on
days 0, 2 and 5 and no repeats; Resend stubbed in-process, cleans up after itself; run it in the
background, killing it mid-way would leave its test order), `baskets` (the same for a test
subscriber's basket, plus the restore link and an old-schedule basket), `tests <job>` (template tests to
the owner only), `status <id>`. From this machine a database round trip takes seconds, so `daily`
runs out of time locally (105 seconds on 27 November, the unpaid job stopping at its budget and
basket reminders logged "no time left"); on Vercel, next to the database, it does not.

**Switching on is the owner's, not an agent's.** Every job stays off until he presses its button.
The template tests he approves from are the ones in his Gmail: `u-fcb4fa85` (unpaid, three
reminders), `b-1672fc9e` (basket, three reminders), `w-5a5947f4` (welcome 2 and 3), `f-aaa263ba`
(the Friday 5% email); welcome 1
(`s-dde2c3e3`) has no switch. Until he switches the unpaid and basket jobs on again after the
6 December test, they log "its template changed since it was approved" and send nothing.

## Marketing consent

**Email capture is consent-first, because the alternative does not work.** There is no way to
read an address off a visitor who never types one, and mailing people who did not opt in breaks
GDPR/PECR and CAN-SPAM — which costs the sending domain its reputation and takes deliverability
for the people who *did* subscribe with it.

Three capture points, one path: the newsletter band, [components/marketing/exit-capture.tsx](components/marketing/exit-capture.tsx),
and the consent box at checkout, all through
[components/marketing/use-subscribe.ts](components/marketing/use-subscribe.ts) →
`POST /api/subscribe` → [lib/marketing/subscribe.ts](lib/marketing/subscribe.ts).

**The checkout box offers a reason to tick (since 19 November 2026).** It still starts unticked.
It leads with "Get up to 15% off your next order", then one short sentence (the `checkout_offer`
wording, about marketing only; the owner asked for as little text as possible); the old `checkout` sentence stays for the rows that agreed to it. The code
is never shown on the page, where anyone could use it without subscribing. It is printed in the
"Order Confirmed" email (`subscriberOfferFor` in lib/orders/orders.ts), and only when the
address is SUBSCRIBED, WELCOME15 is live, this person has never redeemed it, and this order did
not just use it. Ticking the box still starts the welcome sequence (email 1 immediately).

Rules the schema and the route enforce together:

- **A row cannot exist without consent evidence.** `consentText` stores the literal sentence
  shown at the time, from [lib/marketing/consent.ts](lib/marketing/consent.ts), which both the
  form and the server import so they cannot drift. Add new wording rather than editing existing
  wording — past rows must keep what their subscriber actually agreed to.
- **The consent flag is re-checked server-side.** A client posting directly has shown nobody a
  checkbox.
- **The route never reveals whether an address is already on the list.** "Already subscribed" is
  a membership oracle: it turns the form into a way to test who shops here.
- **Unsubscribe is by random token, never by address** — a token derived from the email would
  let anyone unsubscribe anyone. GET confirms, POST acts, because mail scanners prefetch links
  and a GET that unsubscribes gets fired by them.
- **There is no admin "add subscriber".** A row an administrator typed has no consent behind it.
  `unsubscribeSubscriber` is one-way for the same reason.

`SUBSCRIBER_IP_SALT` salts the IP hash kept as origin evidence. Unset is safe — the hash is
omitted rather than falling back to an unsalted digest, which for an IPv4 address is reversible
by brute force and so only looks like protection.

`node --env-file=.env .impeccable/marketing-e2e.mjs` asserts all of the above, including the
refusals, and gives each check its own `x-forwarded-for` so the suite does not trip its own rate
limiter — a test that depends on how recently it last ran is worse than no test.

## The database moved from Neon to Supabase

**On 18 September 2026 the Neon project hit its free-plan quota and refused every connection**,
with `53000: Your account or project has exceeded the quota`. Prisma reports that only as P1001
"Can't reach database server", which reads like a network fault — the real message appears only
through a plain Postgres client (`pg`). The site went down in a way that was easy to misread:
cached pages kept serving (`x-vercel-cache: STALE`) while every live read — admin login, the
sitemap, regeneration — returned 500.

Neon's free plan meters the hours the compute is awake, and this site keeps it awake: 60-second
revalidation, the visit tracker, chat polling, and crawlers across ~800 product pages. Supabase's
free plan has no compute-hour cap, which is why it was chosen. It was rebuilt entirely from the
seed scripts — `db push`, `db:seed-catalogue`, `db:seed`, `db:seed-operations`, `db:seed-journal`,
then `admin:create` with `ADMIN_EMAIL`/`ADMIN_PASSWORD` — and Vercel's production `DATABASE_URL`
/ `DIRECT_URL` were replaced and the site redeployed.

**What the live site had written stayed in Neon**: orders, contacts, customers, subscribers,
reviews, chats, analytics, discounts, settings, admin price and stock edits. Neon's free quota
resets at the start of the month. Then:

```bash
npm run db:import-neon              # dry run: a table-by-table report, writes nothing
npm run db:import-neon -- --apply   # copy
```

[prisma/import-from-neon.ts](prisma/import-from-neon.ts) reads `NEON_DATABASE_URL` (kept in `.env`)
and writes to `DATABASE_URL`. The two databases were seeded separately, so **seeded rows have
different ids on each side** and are matched by natural key (slug, key, email, code, token),
never by id; every foreign key is re-pointed through those maps. The target is always the newer
database, so it wins every conflict: a seeded row is overwritten only if Neon edited it and the
target has not, a returning email keeps the target's contact (and inherits the Neon one's orders
and notes), and the target's subscription row stands as the more recent consent decision. Journal
articles are **reported, not copied** — drafts re-seeded with `--refresh` look exactly like admin
edits — unless `--include-journal`. A re-run adds nothing. Two things still need a person:
delivery zones edited on both sides are left alone and flagged, and an order whose reference is
already taken is skipped and listed.

```bash
node --env-file=.env .impeccable/import-neon-e2e.mjs   # 35 checks, on scratch schemas
```

It builds `import_test_src`/`import_test_dst` schemas on the Supabase server, re-issues the
target's seeded ids to mimic two separate seeds, and always drops both schemas. It keeps
`connection_limit=2`: the session pooler allows ~15 connections on the free plan, and exhausting
it also surfaces as "can't reach database".

**Supabase's Data API must stay closed.** The app connects as `postgres` (owner, `BYPASSRLS`) and
never uses Supabase's REST API or `@supabase/supabase-js`. On 21 October 2026 the Security Advisor
flagged that 7 tables added after the first setup (`discount_redemptions`, `order_events`,
`outbound_messages`, `page_views`, `payment_methods`, `search_queries`, `visitors`) had RLS off while
`anon`/`authenticated` held full table grants — readable and writable by anyone with the anon key.
Fixed by enabling RLS on all 32 tables, revoking every table and sequence grant from `anon` and
`authenticated`, and revoking their default privileges for tables `postgres` creates. **A new table
added by `db push` must get `alter table … enable row level security`** to keep the Advisor quiet;
the revoked defaults already keep it unreachable.

**Backups.** [scripts/backup-db.mjs](scripts/backup-db.mjs) exports every Prisma model to
`backups/<ISO timestamp>/<Model>.json` (gitignored; the folder is inside OneDrive, so it also syncs
off-machine) and then deletes its own timestamped backups older than `BACKUP_KEEP_DAYS` (7) —
folders named any other way are never touched. Windows Task Scheduler runs it every 3 hours as
"MrAnabolics DB backup" through [scripts/backup-db.vbs](scripts/backup-db.vbs) →
[scripts/backup-db.cmd](scripts/backup-db.cmd), hidden, logging to `backups/backup.log`. Editing
the task while it runs kills that run (`0xC000013A` in the log), which is harmless.

## Countries and languages

A **country selector** sits beside the theme toggle ([components/layout/country-selector.tsx](components/layout/country-selector.tsx);
inside the menu sheet on phones, because the 360px header row is full). Countries are in
[lib/countries.ts](lib/countries.ts): US, GB, CA, AU, ES, FR, DE, IT and "Other". The choice is a
`mra_country` cookie plus localStorage; with none, the browser's time zone gives a
**preselection only — nothing ever redirects** (until 24 November 2026 `/api/geo` returned the
CDN's country header; it was stopped to save server calls).

**Languages: English at bare paths, Spanish/French/German/Italian under `/es` `/fr` `/de` `/it`**
([lib/i18n/](lib/i18n/), pages in `app/(storefront)/[lang]/`). Only the paths listed in
[lib/i18n/routes.ts](lib/i18n/routes.ts) are translated — home, `/shop`, the injectables,
orals and post-cycle categories and seventeen compound pages (added on 2 December 2026:
testosterone propionate, trestolone, Anadrol, oral Primobolan and methyltestosterone, each
searched for in those languages, then the post-cycle category with Proviron and Nolvadex). The
translated post-cycle pages follow their English pages: the certificate guide for "is it
genuine" and no legal question, because tamoxifen is not a steroid; only injectables and orals
get the counterfeit guide and the steroid law answer (`isSteroid` in
[lib/i18n/collection-faq.ts](lib/i18n/collection-faq.ts)). `runningName` keeps brand names
capitalised inside sentences; a new brand-led compound name must be added to its list.
`dynamicParams = false` makes anything else under a
prefix a 404, so English text is never served at a language URL. Choosing a country switches
language only where a translation exists. Each translated page declares its own canonical plus
hreflang for all five and `x-default`; `<html lang>` comes from the path via
[components/i18n/html-root.tsx](components/i18n/html-root.tsx); the sitemap lists every
translation. Adding a page = add it to `routes.ts` and its copy to the dictionaries. The editorial
policy applies in every language — "dosage" in French means strength and is fine.

**Approximate local prices** (EUR, GBP, CAD, AUD) use the ECB daily rates from frankfurter.dev
([lib/currency/rates.ts](lib/currency/rates.ts), cached a day). Any failure returns null and the
site shows USD alone — there is deliberately no fallback table. Checkout always charges USD and
starts its country field from the selector. **Delivery pages:** `/delivery` and
`/delivery/{united-kingdom,canada,australia}`, built from the delivery zones.

## Search

[lib/search/match.ts](lib/search/match.ts) matches accent-folded text ([fold.ts](lib/search/fold.ts))
with Levenshtein tolerance and an alias table (gyno, test, tren, deca, npp, dbol, var, winny, pct,
plus trade names: sustanon/sustaplex → the Susta products, testoviron → enanthate). An alias key of
five letters or more also matches when misspelt ("sistaplex"). Stopwords ("like", "minutes",
"price", "tiene"…) are dropped from the query, and numbers match exactly — "400" is a strength, not
a near-miss for "500".

`/api/catalogue` tries three passes: every word strictly, every word loosely, then
`closestByWords` — the products matching the MOST words (at least one a word, not a number),
strict before loose. Anything but the first is flagged `similar`, so the dialog labels it "Closest
products/articles". The search dialog scopes by page: `/blog` searches articles
(`/api/journal/search`), shop/product/brand/category pages search products, anywhere else both —
and in every scope it lists matching **help pages** first (returns, shipping, delivery by country,
FAQ/payment, contact, privacy, terms), from `HELP_PAGES` in the dialog. `/api/track/search` drops
any term containing `{` or `}`: crawlers open `/shop?q={search_term_string}` from the WebSite
JSON-LD template, and that is not a customer search.

The failed searches that drove this (October 2026): "Sistaplex like 5 minutes", "Tren entha",
"Testoviron", "Ultima-Anomass 400 Mix", "return".

## Saved baskets and basket reminders

**Since 27 November 2026 the basket is saved at checkout only** (the owner's decision; see
"Staying inside Vercel's free allowance"). From 24 to 27 November nothing was saved; before that
the cart was copied on every change. Reminders run on the one daily timer (see "Automation").
Measured that day: of the 19 saved baskets that reached the checkout and were not ordered, 5 came
from a browser already linked to a SUBSCRIBED contact, so no extra visitor linking was added.

The cart still lives in localStorage; from October 2026 the server also kept a **copy** per
browser, in the `Basket` table ([lib/basket/](lib/basket/)), keyed on the analytics visitor
(`mra_vid`). It exists for two things the browser cannot do: remind a subscriber about a basket
they left, and restore that exact basket on another device from a link.

- **Saving.** Only the checkout posts the cart's ids and quantities to `/api/basket`, once per
  visit, with `checkout: true`, stamping `checkoutAt` (components/checkout/checkout-flow.tsx).
  `StoreProvider` no longer posts on every change. The server prices every line from the
  database — the browser's names and prices are never stored. No `mra_vid` cookie, nothing
  saved. Always 204, never throws. A browser is linked to a person (`Visitor.contactId`) only when
  they subscribe or send an enquiry, including ticking the box at checkout.
- **Ordering.** `submitCheckout` calls `markBasketOrdered` with the visitor cookie, so a basket
  that became an order is never reminded about.
- **Reminding.** [lib/basket/reminders.ts](lib/basket/reminders.ts): up to three per basket
  (since 5 December 2026; it was one), counted from `checkoutAt`: the same day (from 2 hours),
  from 2 days, and the last from 5 days, each after the one before and at least 20 hours apart,
  within 14 days. Only when the browser is linked to a Contact whose Subscriber is SUBSCRIBED,
  never if they ordered since, one basket at a time per person (a first reminder waits while
  another basket of theirs was reminded in the last 7 days), in-stock lines only. A basket
  reminded under the old one-email schedule ("We send this once") gets no more. WELCOME15 is
  offered only to someone with no paid order who has not redeemed it. The basket is claimed
  (`remindedAt`, compare-and-set) before each send and released only for a passing reason
  (refused by Resend, the run's cap, already had a marketing email today). A
  `MESSAGE_RECORDED` line goes on the contact's timeline. Template:
  [lib/email/basket-reminder.ts](lib/email/basket-reminder.ts), sent through the automation's
  sender with one-click List-Unsubscribe and the postal address.
- **Restoring.** The email's button opens `/basket/restore?token=…`; only the SHA-256 is stored,
  valid 30 days from the latest reminder. The token is `restoreTokenFor(basket.id)`, an HMAC
  with `AUTH_SECRET`, so all three emails carry the same working link (until 5 December 2026 it
  was 32 random bytes, which is how an old-schedule basket is recognised). It replaces the cart with the saved lines at today's prices,
  in stock only, and opens the checkout. `/basket` is disallowed in robots.ts.
- **Switching it on.** It is the second job of the daily timer in "Automation": switched on at
  Admin → Automation (setting `basket_reminders_enabled`, off by default), which also needs the
  owner's template approval, `CRON_SECRET` on Vercel and the postal address (set).

Holding a basket is not consent: a visitor who never subscribed is never mailed, whatever is in
their basket.

## Being found: Bing, IndexNow and `/llms.txt`

The October 2026 SEO review found Bing held almost none of the site — and Bing is the index behind
ChatGPT search, Copilot and DuckDuckGo. [scripts/indexnow.mjs](scripts/indexnow.mjs) pushes URLs to
IndexNow (Bing, Yandex, Seznam, Naver): no argument submits every sitemap URL, arguments submit
just those paths. Ownership is the key file `public/66a4cbfef674424b4b2d013361099512.txt`, which
must stay deployed; the key is public by design. Run it after a deploy that adds or retires pages.

[app/llms.txt/route.ts](app/llms.txt/route.ts) serves `/llms.txt` (llmstxt.org): the store described
for AI assistants, built hourly from the same reads as the pages — categories and compounds with
listing counts and price ranges, manufacturers, the sourced guides only, delivery zones and rates,
payment methods, the minimum order. It states the domain and that mranabolics.com is a different
business, because a London shop trades under that near-identical name and Google sends brand
searches for "mranabolics" to it.

What the review also established, for whoever picks this up: Google shows an AI Overview warning
against buying testosterone online above the shop results for "testosterone enanthate for sale"
(US), "buy steroids uk", the Spanish query and the UAE query — not for the German one — which
lowers clicks without any change in position; Perplexity answers buying questions with "avoid the
steroid-sale sites". Assistants will not recommend a shop as a place to buy; the realistic aim is
to be the cited source for informational questions.

## The CRM

**`Contact` and `Subscriber` are separate tables, and that separation is the whole design.**
`Subscriber` is a *marketing consent record* — the schema offers no way to write one without
evidence someone ticked a box. `Contact` is *the person*. Somebody who writes to support has a
real relationship with the business and has consented to nothing; collapsing the two would force
a choice between refusing to record that enquiry and manufacturing consent for it.

So **a Contact row is never permission to email anyone.** The linked `Subscriber` is the only
thing that grants that, and `marketingConsent()` in [lib/crm/contacts.ts](lib/crm/contacts.ts) is
the only way to ask. It is a function rather than a boolean column because a flag copied onto the
contact goes stale the moment someone unsubscribes, and the failure mode is mailing people who
opted out.

[lib/crm/contacts.ts](lib/crm/contacts.ts) is the write path: `upsertContact`, `recordActivity`,
`attachContactForSubscriber`. There is deliberately **no** "add contact and subscribe them"
helper — the moment one exists, somebody calls it from a form that showed no checkbox.

Staff **can** add a contact by hand at `/admin/contacts/new`, which is ordinary CRM work: you met
them, they rang you. `createContact` stamps `firstSource` as `added by staff` and has no path to
the subscriber table, so a typed-in row can never later be mistaken for someone who opted in. The
screen says so before it asks for anything, and there is no consent checkbox on it — a box an
administrator ticks on someone's behalf is evidence of nothing.

**Deleting a contact keeps their Subscriber row.** That row is the suppression record: deleting it
would make an opt-out reversible by the next sign-up. What deletion does do is end live consent —
a SUBSCRIBED contact is unsubscribed as part of the delete, because removing someone from the CRM
while still mailing them is incoherent, and fewer emails is always the safe direction. Enquiries,
notes and activity cascade away with the person.

**No interactive transactions in this area, deliberately.** `prisma.$transaction(async tx => …)`
holds a connection open across several remote round trips; against Neon behind PgBouncer that blew
Prisma's 5s ceiling and then deadlocked two admin writes against each other. Everything here is
either a single nested write (atomic on its own) or a batched `prisma.$transaction([...])`, which
is one round trip. `recordActivity` nests the activity row into the `lastActivityAt` bump for the
same reason. If you add a CRM write, follow that shape.

**`ContactActivity` is append-only.** Nothing edits or deletes a row; a timeline you can rewrite
answers no question you would ask a timeline. Consent events land there too, which is what lets
"when did they opt in, and from where" be answered on one screen. Each summary is written for a
human *at the point it happens* — reconstructing a sentence later from a type and a foreign key
is how timelines end up saying "status changed" and nothing else.

**Enquiries.** `/contact` now posts to [app/api/enquiry/route.ts](app/api/enquiry/route.ts) →
[lib/crm/enquiries.ts](lib/crm/enquiries.ts). Rules it holds, all covered by the harness:

- **An enquiry never touches the subscriber table.** Replying to someone who wrote to you is
  correspondence and needs no opt-in; it is also not permission to send anything else.
- Subjects come from [lib/crm/subjects.ts](lib/crm/subjects.ts), imported by both the form and
  the route — the same trick as `consent.ts`, for the same reason.
- Rate limited per IP, and it carries a **honeypot** that answers exactly like a success. Telling
  a bot it was caught is telling it how to pass.
- It never reveals whether an address is already known, for the same membership-oracle reason
  `/api/subscribe` does not.
- **A phone number is required** (since 8 November 2026), checked in the form and again in the
  route by the checkout's rule, `checkPhone` in [lib/checkout/phone.ts](lib/checkout/phone.ts).
  It is kept on `Enquiry.phone`, as typed, and copied to `Contact.phone` only when the contact has
  none. Messages from before then have no phone. `/admin/enquiries` shows it as a tap-to-call
  link and its search matches it.

`handledAt` is stamped once, when an enquiry first leaves the open states, and reopening never
clears it — how long somebody waited for an answer is a fact.

The contact form's "not connected" notice is **gone, because it is no longer true**. It now says
the message is stored and reaches the queue but no automatic email is sent. Keep that precise: a
reply comes from a person, in a mail client, because this build sends no email.

`/api/admin/contacts.csv` exports the current tab. It carries a **`marketing_consent`** column
derived from the linked Subscriber, never from the contact — a contact export that travels without
it is how a CRM list ends up loaded into a sending platform as though every row were mailable.

**Admin screens** are `/admin/contacts`, `/admin/contacts/new`, `/admin/contacts/[id]` and
`/admin/enquiries`, under a CRM menu group whose bubble counts enquiries awaiting a person — the
position wp-admin uses for comments awaiting moderation. Both list tables are WP_List_Table shaped
and keep the behaviours products-table.tsx calls correctness rather than style: selection pruned
when the visible rows change, and delete naming what it is about to remove. On the contact screen the consent panel comes first and is stated
in a sentence, because "SUBSCRIBED" sitting next to a stage of "Qualified" invites reading a
staff judgement and a person's own decision as the same kind of fact.

`ContactStage` deliberately has **no CUSTOMER value**: no order can be placed on this build, so
that stage could only ever be asserted, never earned.

Admin forms use `onSubmit` + `new FormData(event.currentTarget)`, never `<form action={fn}>` with a
client function. This is React 18: that is a React 19 feature and here it fails silently — the
button looks like it worked and no row is ever written.

```bash
npm run db:backfill-crm   # one-off: give pre-existing subscribers a contact. Idempotent.
node --env-file=.env .impeccable/crm-e2e.mjs           # the public path and its refusals
node --env-file=.env .impeccable/crm-admin-e2e.mjs     # the admin: add by hand, select-all, delete
node --env-file=.env .impeccable/crm-controls-e2e.mjs  # every control, checked against the database
```

`crm-e2e.mjs` asserts the refusals and the honeypot, and above all that a submitted enquiry leaves
**no** subscriber row and **no** `SUBSCRIBED` activity behind. `crm-admin-e2e.mjs` drives the real
admin and asserts the two things that would be expensive to get wrong: adding a contact by hand
writes no consent, and deleting a subscribed contact leaves the suppression record standing.

Both admin harnesses wait on a heading rather than `waitForURL` after a delete or a create:
`router.push` is a client-side transition, so no `load` event fires and `waitForURL` times out on a
flow that worked perfectly.

Note for anyone editing the other harnesses: subscribing now also creates a contact, so
`marketing-e2e.mjs` cleans up `@example.test` contacts as well. A suite that removes only the
subscriber leaves an orphan person behind and the contact list fills with probes.

## Orders

**The `Order` model has no payment fields, and that is the design rather than a gap.** No amount
paid, no transaction id, no gateway reference, no payment status. This build collects no money, so
a half-present payment column would be worse than none: it invites a screen that says "paid" on
the strength of somebody ticking it. `orders-e2e.mjs` asserts the absence against
`information_schema`, not against the Prisma client, so a column added later fails the suite.

What the model does cover is everything after the money question — what was ordered, at what price,
where it is going, and how far along it is.

**The storefront checkout now creates orders too** (see "Payments and checkout, as built"), through
the same `createOrder` as `/admin/orders/new`, the back-office path for one placed by phone or
email. Payment state still has no columns: the crypto payment id lives in `notes`, and CONFIRMED
means paid. Orders placed through the very first crypto route (before the server priced
everything) have no items and no shipping recorded — `MRA-06625956-LQJ0X` is one.

**Lines are snapshots.** `OrderItem` copies the product's name, slug and unit price at the moment
the line is created and never reads them back through the relation. Renaming or repricing a product
must not restate what somebody bought last month — which is also why `productId` is nullable and
`onDelete: SetNull`: deleting a product blanks the link rather than destroying the record of the
sale. Totals are stored for the same reason, never recomputed from today's catalogue.

**The delivery address is captured onto the order,** not read from the contact at render time.
People move; where a past parcel went is a fact about that parcel.

**Milestone stamps are set once.** `confirmedAt`, `shippedAt` and `cancelledAt` are written the
first time an order reaches each state and are never cleared by moving it back — the same rule as
`handledAt` on `Enquiry`. How long something took is a fact.

`reference` (`MRA-XXXXXX`) exists because `id` is a cuid nobody can read down a phone line. Its
alphabet omits O/0 and I/1/l, and `uniqueReference()` retries on collision rather than trusting
randomness.

Order milestones also land on the customer's `ContactActivity` timeline (`ORDER_PLACED`,
`ORDER_STATUS_CHANGED`), so one screen answers the whole relationship. Deleting an order leaves
those lines: the order existed, and the timeline is append-only.

```bash
node --env-file=.env .impeccable/orders-e2e.mjs
```

## The admin, in full

The menu is Dashboard, Products, Orders, Live Chat, Delivery, Discounts, CRM, Audience (Analytics,
Subscribers, Messages, Campaigns), Reviews, Search, Media, Journal, Payments, Email, Settings.
`components/admin/wp-chrome.tsx` owns it; a section whose highlight covers more routes than its
own href needs an entry in `FAMILIES` (Products, CRM and Audience each have one). The bar bubble
counts **pending reviews** and links to the moderation queue, which is the position wp-admin uses
for comments awaiting moderation. Menu bubbles count open enquiries, open orders and pending
reviews — things a person still has to act on, never totals.

Each area owns its own action file (`discount-actions.ts`, `delivery-actions.ts`,
`review-actions.ts`, `campaign-actions.ts`, `message-actions.ts`, `settings-actions.ts`,
`analytics-actions.ts`). They are separate so that a change to one area cannot break another's
imports, and every one of them follows the same three rules: `requireAdmin()` first inside the
action, `{ok}|{ok:false,error}` back, and `runAction` at every call site.

### Analytics, and what is deliberately not collected

**A visitor is a random token in a first-party cookie and nothing else.** `mra_vid` is generated
server-side by `/api/track`; it is not derived from an IP, a fingerprint or anything about the
person, so clearing cookies genuinely resets it. **No raw IP is stored on `Visitor` or
`PageView`.** Country comes from the CDN's own geo header (`x-vercel-ip-country`, `x-nf-geo`,
`cf-ipcountry`) or is null. Referrers are reduced to a bare hostname before storage — a full
referrer URL can carry someone else's query string, which is their data leaking into ours — and
query strings are stripped from the path.

`Visitor.contactId` is written in exactly one kind of moment: somebody typed their own address
into the newsletter or the contact form and submitted it. `lib/analytics/identify.ts` does it
from `/api/subscribe` and `/api/enquiry`, scoped to rows where `contactId` is still null so the
first identification wins and a shared browser cannot reassign an earlier person's history.
Analytics never works out who somebody is; the person tells it. That module is separate from
`track.ts` on purpose — the tracker must not be able to do this on its own.

The whole thing is behind the `analytics_enabled` setting, checked in `recordView`/`recordSearch`
*and* at the mount point in the storefront layout. `/api/track` always answers 204 and never
throws: a failed analytics write must never be the reason a page misbehaves.

`/admin/search` is the more valuable of the two screens. A term that returned nothing is a
customer telling you in their own words what they came for and could not find — the only
analytics row that names a gap in the catalogue rather than describing traffic. Searches were
reported by `components/analytics/use-search-log.ts`, debounced ~900ms so "test" arrives as one
row rather than four prefixes, and deduplicated per mount. **Search logging is off since
24 November 2026** (the hook is a no-op, to save server calls); the screen shows what was
logged before. Restore the hook from git history to turn it back on.

### Discounts

`evaluateDiscount` is the only door. It runs server-side at `/api/discount/validate` and again
when an order is recorded, because **a price the browser works out is a price the browser can
change** — the checkout hook holds a quote, never an authority. The clock beats the status
column: a past `endsAt` is refused even while the row still says ACTIVE, so `expireDiscountsPastEnd()`
is housekeeping rather than enforcement.

**`not-found` and `expired` are the same sentence to a shopper.** Distinguishing them turns the
box into a way to enumerate live codes — the same reasoning that stops `/api/subscribe` revealing
whether an address is on the list. The true reason is exported separately for admin surfaces.
Do not let a later "clearer error messages" pass split them.

`Order.discountCode` and `Order.discountTotal` are snapshots, like the line prices: editing or
deleting a `Discount` later must not restate what an order was actually given. Neither is a
payment field — they record what was charged, not what was collected, and `orders-e2e.mjs` still
passes its column check.

**`createOrder` re-evaluates the code and is the only place the money is decided.** The admin form
posts a CODE, never an amount; `lib/orders/orders.ts` calls `evaluateDiscount` again against the
live table, applies it, and only then calls `redeemDiscount` — after the order row exists, so a
crash between the two undercounts rather than consuming a limited code on an order that never
landed. A code that has lapsed between quoting and saving does **not** fail the order: somebody is
on the phone, and refusing to record what they bought is the wrong trade, so it is simply not
applied.

`/admin/orders/new` renders a capped, searchable slice of the catalogue rather than all ~790
products. Any product with a quantity on it stays listed whatever the search says — the server
pairs `productId` and `quantity` by index across the rendered inputs, so a row that is filtered
out is a line that was never ordered.

### Delivery

A named zone beats the catch-all regardless of `position`; `position` only breaks ties between
two zones that both name the country. An **empty `countries` list is the rest-of-world zone**, and
deactivating a zone hands its countries back to that catch-all rather than blackholing them.
`/admin/delivery` warns when there is no active catch-all, when there are two, when two active
zones claim the same country, and when a zone has no active rate — each of those is a state where
some customer is offered nothing and nobody would otherwise notice.

`quoteDelivery` returns `{ zone, options }` rather than a bare array, because "no zone covers this
country" and "the zone covers it but this basket qualifies for nothing" need different copy. The
preview panel on the admin screen is what makes a rates table trustworthy: without it nobody can
tell whether the zones actually work.

### Reviews

**An unapproved review is never visible, and the star rating never counts one.** Both halves
matter. `lib/db/catalogue.ts` filters `reviews` on `status: 'APPROVED'` in `productInclude`, and
`Product.rating`/`reviewCount` are recomputed from approved rows only — reading every row while
the rating counted approved ones would put the two into permanent disagreement, which is exactly
what moderation exists to prevent. On a controlled-substance catalogue an unreviewed "cured my X"
is a claim the shop is publishing, whoever typed it.

`/api/review` has **no rate limit** (the owner wants unlimited reviews from one person or
connection; moderation is the control), hashes the address with `lib/ip-hash.ts` and carries a
honeypot that answers exactly like a success.

**Staff can edit a review** (`editReviewAction` in `app/admin/review-actions.ts`): headline, body
and date. The first edit copies the customer's words into `originalTitle`/`originalBody`/
`originalDate`, and `editedAt`/`editedBy` record who changed it; the product page shows "Edited by
MrAnabolics". The date cannot be in the future or before the product's `createdAt`. The product
page shows no star summary or rating count above the reviews.

**The in-house reviews stay, at the owner's decision.** The 55 approved reviews (13 products) were
written in-house and approved by one staff account. On 26 October 2026 they were briefly moved to
REJECTED during the SEO work and then **restored the same day at the owner's direction** — leave
them published; do not unpublish them again. The risk, recorded so the owner's choice is an
informed one: Google treats reviews not written by buyers as review spam, and the product page says
reviews come from the review form.

**Real reviews are asked for instead.** When staff move an order to **Delivered**, `setOrderStatus`
sends one email ("Your order … has arrived — how was it?") with a **Write a review** link per
product to `/product/<slug>#reviews`, in place of the bare status email, and records an order
event "Review request emailed." so it is never sent twice for the same order. It **never touches the subscriber table**: writing a review
is not consent to be emailed. `moderatedAt`/`moderatedBy` are re-stamped on every decision, unlike
`Enquiry.handledAt` and the order milestones — those record how long somebody waited, which is a
fact; this records who is answerable for what is on the page now.

### Campaigns and Messages

**There is no Send button anywhere, because this build sends no email.** A campaign is written and
its audience counted; when a person sends it from a real platform they *record* that — the control
says "Record as sent" and asks who and through what. `setCampaignStatus` refuses SENT outright;
SENT is reachable only through `recordCampaignSent(id, sentVia)`, which stamps `sentBy` from the
session and snapshots `recipientCount`. A status dropdown offering "Sent" would let somebody assert
a send with no author and no platform.

`segmentWhere()` in `lib/campaigns/index.ts` is the only place `status: 'SUBSCRIBED'` appears, and
every exported query goes through it — a segment's own clause is ANDed on and **cannot widen the
set**. An unsubscribed address is unreachable from campaigns by construction, not by a filter
someone might forget. Editing a READY campaign drops it back to DRAFT; editing a SENT one is
refused, because its words are the record of what reached people.

Recording a message appends a `MESSAGE_RECORDED` line to the contact timeline with a summary
written for a human at the point it happens. Deleting the message leaves that line standing —
`ContactActivity` is append-only.

### Payments, Email, Settings

`lib/settings.ts` is the only way to read or write a setting, and it is a **declared registry**: a
key that is not in `SETTINGS` cannot be read or written, so a typo is a missing entry rather than a
silently empty value. Every key has a default and `getSettingsSafe()` falls back to it, so a fresh
database — or a sleeping one — renders the site correctly with no settings rows at all.

A settings form posts a hidden `__fields` manifest naming the keys it rendered. Without it,
"absent from the FormData" and "set to empty" are indistinguishable, and saving the Email screen
would blank the announcement bar. It also settles the checkbox problem: an unticked box sends
nothing at all. `saveSettings` validates before writing, so one bad number cannot half-save.

**`/admin/payments` controls whether a method is LISTED, never whether it can take money.**
`connected` is false on every row and no screen can set it. There is deliberately no field for a
wallet address, a merchant id or an API key, and adding one is not a small change: an address
stored there that is nobody's — or somebody else's — is the most expensive mistake this page could
make. The checkout panels now render their notice from the database, so the sentence a customer
reads at the point of entry is the one an administrator wrote.

The System box on `/admin/settings` reports **set / not set, never a value**, and the database
*host* only. A connection string on screen is a leak.

```bash
npm run db:seed-operations   # payment methods + delivery zones. Idempotent, edits preserved.

node --env-file=.env .impeccable/admin-areas-e2e.mjs      # the invariants, against the database
node --env-file=.env .impeccable/admin-screens-e2e.mjs    # every screen loads and is in the menu
node --env-file=.env .impeccable/discount-order-e2e.mjs   # a discount actually applies to an order
```

**Every harness needs `--env-file=.env` now, including the ones that do not touch Postgres.** The
admin sign-in comes from `ADMIN_EMAIL` / `ADMIN_PASSWORD` there, and the harnesses refuse to run
without them rather than falling back to a literal — a password committed to a repository is a
password nobody can rotate without a commit, private repo or not. `.env.example` documents the
two keys.

`discount-order-e2e.mjs` is the one that proves the feature is *connected* rather than merely
present: everything else about discounts can pass while the order is still written at full price
with no redemption recorded, which is exactly the state it was written to catch. It records an
order through the real admin and then checks the money, the snapshot, and the counter.

**Both browser suites navigate with `waitUntil: 'networkidle'`, and that is not incidental.**
Typing into an admin form before React has hydrated sets the DOM value without React seeing the
change event — the quantity is invisible to the component, the submit button never unlocks, and
the failure reads as a broken form rather than a racing test. The same trap sends the login form
to `/api/admin/login` as a bare POST, which answers JSON and strands the browser on the endpoint.

Settings are not seeded: the registry's defaults already cover an unwritten key, and writing them
into the table would only create rows nobody chose.

`admin-areas-e2e.mjs` asserts against Postgres rather than importing `lib/*` — those modules begin
with `import 'server-only'` and throw in plain Node, and a harness that imported the
implementation could only prove it agrees with itself. It re-derives each rule instead: the rating
from approved rows, the delivery coverage from the zone table, the absence of an IP column from
`information_schema`. It leaves the database as it found it.

## Every admin action is wrapped in `runAction`

[components/admin/run-action.ts](components/admin/run-action.ts) exists because of a failure mode
that made the admin look broken while every line of it was correct.

Admin actions return `{ok:true} | {ok:false,error}` for expected failures. But a server action can
also **reject**, and against Neon that is routine: the endpoint suspends when idle and refuses the
first connection that wakes it, so an admin left open for ten minutes hits it on the next click. A
handler shaped like

```ts
setBusy(true);
const result = await someAction(...);
setBusy(false);            // never runs
```

then leaves the button stuck on "Saving…", shows no message, and writes nothing — indistinguishable
from a control that silently does not work. Wrap every action call:

```ts
const result = await runAction(() => someAction(...));
```

That turns a rejection into an ordinary `{ok:false}` the existing notice UI already renders. Every
call site across the admin goes through it; add new ones the same way.

**This drifted once and was worth catching.** Ten call sites had been added without the wrapper —
including the entire product path (`products-table`, `product-form`, `product-create-form`,
`wp-quick-product`), `subscribers-table`, and `attach-image`, plus `inline-editor`, which is the
edit control for Categories, Manufacturers *and* the Journal, so one unwrapped call there froze
three screens. Two of them are the shapes to watch for, because neither looks like a call site:

- a helper module that calls an action on a component's behalf (`attach-image.ts`);
- a component that receives the action as a **prop** (`inline-editor.tsx`), where the call reads
  `action(form)` and greps for the action's name find nothing.

To check the rule holds, look for an `await` on anything from `@/app/admin/*actions` that is not
inside `runAction(() => ...)`. Note that a wrapped call must read its FormData *before* the await:
`event.currentTarget` is null by the time a promise resolves.

## Gotchas

- **The build wakes the database before it starts.** `prebuild` runs `scripts/wake-db.mjs`,
  which issues one `select 1` and retries with backoff for about a minute. This exists because
  `withWakeRetry` gives up after four attempts, and a branch asleep for days takes longer than
  that: the observed failure was 737 `Can't reach database server` errors and an eighteen-minute
  build that produced 3 of 792 product pages. The script is deliberately NON-FATAL — if the
  database still will not answer, the build starts anyway and the per-read retry may yet succeed.
  It loads `.env` itself, because `prebuild` runs before Next has loaded anything.
- **A sleeping Neon endpoint fails the whole build, and the catalogue now retries for it.**
  Neon suspends when idle and refuses the connection that wakes it. The admin survives that
  because every action goes through `runAction`; a static build has nobody to press the button
  again, so one cold start took down all 882 pages with `PrismaClientInitializationError`.
  `withWakeRetry` in [lib/db/catalogue.ts](lib/db/catalogue.ts) retries a CONNECTION failure
  with backoff, and rethrows anything else immediately — retrying a constraint violation only
  fails slower. **How patient it is depends on the phase.** A live request gets four attempts and
  about ten seconds of backoff, because a visitor is waiting. A build keeps retrying until a
  100-second **deadline**, keyed on `NEXT_PHASE === 'phase-production-build'`, which Next sets
  before it spawns the page workers.

  It is a deadline because a count was tried first and made builds worse. On this connection a
  failed connect takes about fifteen seconds, so "seven attempts" could run to 160 seconds on one
  read. Pages render in a single worker (`cpus: 1`), and Next kills that worker when nothing
  completes for `staticPageGenerationTimeout` (180s) — so every page in its queue restarted twice
  and the build died on the third. How long one attempt takes depends on the network; only elapsed
  time bounds anything. Keep the deadline well under the page timeout, or raise both together. If you add another prerendered read that talks to Postgres
  directly, give it the same treatment or a `.catch` fallback, as `/checkout` has.

- **Local builds can fail from this machine when the site is fine.** The owner's connection to
  the Supabase pooler is slow and drops connections (8–12 s per connect), so `next build`
  regularly ends in `Can't reach database` during static generation while Vercel, next to the
  database in us-east, builds the same commit in a minute. To verify a change without a local
  build: push it to a branch, wait for the **preview** deployment (`vercel ls`), and fetch it with
  `MSYS_NO_PATHCONV=1 vercel curl <path> --deployment <url>` — previews sit behind Vercel's login,
  and Git Bash otherwise turns the `/` path into a Windows path. `next dev` renders nothing at
  build time, so it works over the slow link for testing browser-side behaviour. Preview builds
  have their own `DATABASE_URL`/`DIRECT_URL` in Vercel, now also pointed at Supabase.
- **`.vercelignore` rules must start with `/`.** An unanchored `brand` also matched
  `components/brand/`, left the logo component out, and failed a production build. Vercel applies
  the file to Git deployments as well as CLI uploads.

- **Do not run `next build` while `next dev` is running.** They share `.next`, and the dev
  server then serves corrupted chunks — the same failure documented below for clearing `.next`
  mid-start. Stop the dev server first and let it exit.

- **`String.replace` with a replacement STRING interprets `$` patterns.** `$&`, `` $` ``, `$'`
  and `$1` are substitutions, not literals — and `` $` `` means *the entire string before the
  match*. A patch script that wrote a regex containing `` [^/]+$` `` into this file spliced the
  whole document into its own middle, silently and convincingly. Always pass a replacer
  **function** (`s.replace(from, () => to)`) when the replacement text is not a literal you
  control. The same applies to patch scripts under `/tmp`: a quoted bash heredoc has also
  repeatedly eaten a backslash on the way in, turning `\s` into `s` so a regex matched nothing
  while reporting success. Prefer the Edit tool, or plain string `split`/`join`, over regexes
  written through a heredoc.

- `project-tree.txt` is a 2.8 MB generated dump including `node_modules` paths. Exclude it from repo-wide greps.
- The Next dev server corrupts its chunk output after large config changes; symptom is a page that renders but never hydrates, with `main-app.js` 404ing. Fix: kill the server, `rm -rf .next`, restart — but **stop the server first and let it exit**. Clearing `.next` while it is starting corrupts the vendor chunks and serves a 404 stylesheet, which renders the site as raw unstyled HTML. Stale dev compile errors also cascade transient 500s onto unrelated routes — trust `npm run build`, not a single dev-server status code.
- Screenshotting this site has two traps, both handled in `.impeccable/shoot.mjs`: `next-themes` reads `localStorage` once on mount, so a theme class injected after load is silently reverted (seed it before navigation); and an unstyled page photographs like a design catastrophe when it is really a broken server. The harness asserts both the applied theme and the presence of a stylesheet, and fails rather than producing misleading evidence.
- `components/ui/*` are stock shadcn primitives; compose them in `components/product/`, `components/home/`, etc. rather than editing them.
