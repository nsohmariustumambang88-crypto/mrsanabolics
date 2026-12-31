import type { Metadata } from 'next';
import { Hero } from '@/components/home/hero';
import { HeroOffer } from '@/components/home/hero-offer';
import { AssuranceRegister } from '@/components/home/assurance-register';
import { FeaturedCategories } from '@/components/home/categories';
import { ProductsSection } from '@/components/home/products-section';
import { WeeklyDeals } from '@/components/home/weekly-deals';
import { PopularBrands } from '@/components/home/brands';
import { FeaturedCollections } from '@/components/home/featured-collections';
import { RecentlyViewed } from '@/components/home/recently-viewed';
import { doors, spread, PER_DOOR, TILES, PER_TILE } from '@/components/home/home-samples';
import { Testimonials } from '@/components/home/testimonials';
import { TrustBadges } from '@/components/home/trust-badges';
import { WhyChoose } from '@/components/home/why-choose';
import { BlogTeaser } from '@/components/home/blog-teaser';
import { toJournalCard } from '@/lib/journal/fields';
import { Newsletter } from '@/components/home/newsletter';
import { InstagramGallery } from '@/components/home/instagram-gallery';
import { PromoBand } from '@/components/home/promo-band';
import { promoShowcase } from '@/lib/catalogue/promo-showcase';
import { getProducts, getCategories, getBlogPosts, getTestimonials, newestFirst, toSummary } from '@/lib/db/catalogue';
import { advertisedDiscount, promotedCode, promotionTitle } from '@/lib/discounts';
import { getSettingsSafe } from '@/lib/settings';
import { SITE } from '@/lib/site';
import { referencePrice } from '@/lib/pricing';
import { alternatesFor } from '@/lib/i18n/routes';

export const metadata: Metadata = {
  /* Absolute, so the brand leads on the one page a searcher is most likely to see. */
  title: { absolute: `${SITE.name} — ${SITE.tagline}` },
  description: SITE.description,
  /* Canonical to itself, plus hreflang for /es, /fr, /de, /it and x-default. */
  alternates: alternatesFor('en', '/'),
};

/*
  Pacing.

  This page used to run four identical four-across product rows and two same-size card grids —
  one rhythm repeated until the scroll ended. Construction now alternates: a split index, a
  four-across grid, a ruled category index, a feature-plus-list, a numbered sequence, a name
  list, a sheet strip. A dense passage earns a quiet one.

  "Two ways in" answers the two-audience split the user confirmed, so it sits directly under
  the hero rather than eleven thousand pixels below it. New and trending stay reachable from
  it and from /shop's own filter list.
*/

/* Re-read at most once a minute; see the note in app/layout.tsx. */
export const revalidate = 604800;

/** How long a listing counts as a new arrival on the home page. */
const NEW_ARRIVAL_DAYS = 30;

export default async function Home() {
  const [products, categories, posts, testimonials] = await Promise.all([
    getProducts(),
    getCategories(),
    getBlogPosts(),
    getTestimonials(),
  ]);

  /*
    The samples for the two home sections, chosen HERE rather than in the browser. Both used to
    read the whole catalogue from the client context; that context is why every page carried it.
  */
  const photographed = products.filter((p) => Boolean(p.images[0]));
  const doorSamples = Object.fromEntries(
    doors.map((door) => [
      door.slug,
      spread(photographed.filter((p) => door.categories.includes(p.categorySlug)), PER_DOOR).map(toSummary),
    ])
  );
  const tileSamples = Object.fromEntries(
    categories
      .slice(0, TILES)
      .map((c) => [c.slug, spread(photographed.filter((p) => p.categorySlug === c.slug), PER_TILE).map(toSummary)])
  );

  const bestSellers = products.filter((p) => p.isBestSeller);
  const deals = products.filter((p) => p.isDeal);
  /*
    New arrivals: flagged new AND added in the last NEW_ARRIVAL_DAYS, newest first. The flag alone
    is not enough: the first catalogue load flagged one listing per group as new in September 2026,
    and a row padded with those would call seven-week-old listings new and put prescription
    medicines on the home page that nobody chose to feature. With nothing recent the row is
    simply not shown (ProductsSection renders nothing for an empty list); /shop?filter=new still
    lists every flagged product, newest first.
  */
  const arrivedSince = new Date(Date.now() - NEW_ARRIVAL_DAYS * 864e5).toISOString();
  const newArrivals = products
    .filter((p) => p.isNew && (p.createdAt ?? '') >= arrivedSince)
    .sort(newestFirst);

  /* Top-rated products with most reviews for SEO boost */
  const topRated = [...products]
    .sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0))
    .slice(0, 8);

  /*
    The hero's offer card.

    Only deals with a REAL markdown — a compare-at price above the price — because an "On offer"
    badge over a product that costs what it always did is a claim with nothing under it. Ordered
    by the share of the price saved, so the strongest offer leads; `sort` is stable, so ties keep
    catalogue order and the server and the browser agree on which one is first.
  */
  const savingShare = (p: (typeof products)[number]) => {
    const was = referencePrice(p);
    return was ? (was - p.price) / was : 0;
  };
  const offers = deals
    .filter((p) => referencePrice(p) !== null)
    .sort((a, b) => savingShare(b) - savingShare(a))
    .slice(0, 6)
    .map(toSummary);

  /*
    Nothing with a real markdown (the reference prices are switched off — see lib/pricing.ts): the
    card still rotates, through up to six in-stock products the admin flagged as deals, then best
    sellers, framed as featured products and nothing more — no "was" price, no percentage.
  */
  const featuredPool = [...deals, ...bestSellers].filter(
    (p, i, all) => p.inStock && Boolean(p.images[0]) && all.findIndex((q) => q.id === p.id) === i
  );
  const featured = (featuredPool.length ? featuredPool : products.slice(0, 1)).slice(0, 6).map(toSummary);

  /* A code, only if an administrator named one and the checkout would accept it right now. */
  const settings = await getSettingsSafe();
  const promoName = promotedCode(settings.hero_promo_code);
  const promoCode = promoName ? await advertisedDiscount(promoName) : null;
  /* The promotion band under the hero; it shows itself only while the code is counting down. */
  const promoTitle = promotionTitle(settings.hero_promo_title);
  const promoShots = promoCode ? promoShowcase(products) : [];

  /* Server-rendered so a crawler sees the catalogue on first request, not after hydration. */
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Featured compounds',
    itemListElement: bestSellers.slice(0, 8).map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE.url}/product/${p.slug}`,
      name: p.name,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }}
      />

      <Hero />

      <PromoBand promo={promoCode} title={promoTitle} shots={promoShots} />

      {/* Promotional card in separate section with white background */}
      <section className="border-b border-rule bg-paper">
        <div className="mx-auto max-w-[86rem] px-4 py-8 sm:px-6 sm:py-12 lg:px-10 lg:py-16">
          {offers.length > 0 || featured.length > 0 ? (
            <div className="rounded-lg border border-rule bg-card">
              <div className="p-4 sm:p-6 lg:p-8">
                <h2 className="mb-6 font-display text-2xl font-semibold text-ink">Featured Offer</h2>
                <div className="max-w-sm">
                  <HeroOffer offers={offers} featured={featured} promoCode={promoCode} />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>
      <RecentlyViewed />
      <FeaturedCollections samples={doorSamples} />
      <AssuranceRegister />
      <TrustBadges />

      {/*
        Summaries, not records, into client components. Passing the full Product put long copy,
        FAQs and reviews for every best seller and every deal into this page's RSC payload — dozens
        of records nobody on the home page reads. Best sellers are also cut to what is shown; the
        deals list stays whole because its heading states the true total.
      */}
      <ProductsSection
        title="Best sellers"
        description="The compounds that move fastest, with the specification and batch record attached to each one."
        href="/shop?filter=best-sellers"
        products={bestSellers.slice(0, 8).map(toSummary)}
      />

      <ProductsSection
        title="New arrivals"
        description={`Added to the catalogue in the last ${NEW_ARRIVAL_DAYS} days, newest first.`}
        href="/shop?filter=new"
        products={newArrivals.slice(0, 8).map(toSummary)}
      />

      <FeaturedCategories />
      <WeeklyDeals products={deals.map(toSummary)} />
      <WhyChoose />
      <PopularBrands />

      {/* Top-rated products section for SEO and conversion */}
      <ProductsSection
        title="Highest Rated"
        description="Most reviewed and trusted by our community."
        href="/shop?sort=rating"
        products={topRated.map(toSummary)}
      />

      <InstagramGallery samples={tileSamples} />
      <Testimonials testimonials={testimonials} />
      <BlogTeaser posts={posts.slice(0, 4).map(toJournalCard)} />
      <Newsletter />
    </>
  );
}
