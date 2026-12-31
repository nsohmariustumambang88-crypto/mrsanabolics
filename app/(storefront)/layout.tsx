import { CatalogueProvider } from '@/components/providers/catalogue-provider';
import { SettingsProvider } from '@/components/providers/settings-provider';
import { StoreProvider } from '@/components/providers/store-provider';
import { SiteHeader } from '@/components/layout/site-header';
import { SiteFooter } from '@/components/layout/site-footer';
import { CartDrawer } from '@/components/cart/cart-drawer';
import { SearchDialog } from '@/components/search/search-dialog';
import { ExitCapture } from '@/components/marketing/exit-capture';
import { RestockAlertsModal } from '@/components/marketing/restock-alerts-modal';
import { PromoPopup } from '@/components/marketing/promo-popup';
import { PromoStrip } from '@/components/marketing/promo-strip';
import { FridayBanner } from '@/components/offers/friday-banner';
import { advertisedDiscount, promotedCode, promotionTitle } from '@/lib/discounts';
import { promoShowcase } from '@/lib/catalogue/promo-showcase';
import { VisitTracker } from '@/components/analytics/visit-tracker';
import { ChatwootWidget } from '@/components/chat/chatwoot-widget';
import { WhatsappWidget } from '@/components/chat/whatsapp-widget';
import { ScrollReveal } from '@/components/motion/scroll-reveal';
import { TabBar } from '@/components/layout/tab-bar';
import { Splash, SPLASH_BOOT } from '@/components/layout/splash';
import { getCategories, getBrands, getProducts } from '@/lib/db/catalogue';
import { getSettingsSafe, asBoolean, asNumber } from '@/lib/settings';
import { CountryProvider } from '@/components/providers/country-provider';
import { getRates } from '@/lib/currency/rates';
import { getDeliverySummary } from '@/lib/delivery/summary';

/*
  The storefront shell.

  This used to live in the root layout, which meant every route inherited it — including
  /admin. That was wrong three ways: the admin rendered a shop header, footer and cart drawer
  it has no use for; it paid for the catalogue query on every page; and when the database was
  briefly unreachable the ADMIN LOGIN went down with it, because the shell it rendered inside
  needed a catalogue it could not fetch. The tool for fixing a broken database should not
  itself require the database to be healthy.

  Now the chrome and the catalogue belong to this route group alone, and /admin renders
  beside it rather than inside it.
*/

/*
  Regenerated at most once a week. Every regeneration counts against Vercel's ISR write
  allowance, which is billed in 8 KB units, so one product page (~110 KB) costs about 28. At once
  a minute the Hobby plan ran out. At once an hour, with search engines revisiting ~800 product
  pages, the `marz3` team was blocked for fair use (24 November 2026).

  Nothing on these pages changes on its own. Prices, stock, flags, settings, delivery zones and
  the advertised code change only through the admin, and every such save marks the pages that
  show it stale (refresh() in app/admin/actions.ts, settings-actions.ts, delivery-actions.ts,
  discount-actions.ts). Orders do not change stock. The week is a fallback for the exchange
  rates behind the approximate local prices.
*/
export const revalidate = 604800;

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  /* One read per render, shared with every client component through the provider. */
  /*
    Settings come through `getSettingsSafe`, which falls back to the declared defaults rather
    than throwing: the announcement line is a refinement, and a sleeping database should cost
    the site its custom wording, never its home page.
  */
  /*
    The country selector's data: the ECB rates (null when that read fails, and then nothing is
    converted) and the delivery zones (an empty list when the database is unreachable). Both
    fail soft, so neither can take the storefront down.
  */
  const [categories, brands, settings, rates, zones] = await Promise.all([
    getCategories(),
    getBrands(),
    getSettingsSafe(),
    getRates(),
    getDeliverySummary(),
  ]);

  /*
    The promotion popup announces only the code named in `hero_promo_code`, and only while
    `advertisedDiscount` says the checkout would accept it. It never throws; null hides the popup.
  */
  const promoCode = promotedCode(settings.hero_promo_code);
  const promo = promoCode ? await advertisedDiscount(promoCode) : null;
  const promoTitle = promotionTitle(settings.hero_promo_title);
  /* Three pack shots for the popup, read only while there is a promotion to show them in. */
  const promoShots = promo ? promoShowcase(await getProducts().catch(() => [])) : [];

  return (
    <CatalogueProvider value={{ categories, brands }}>
      <SettingsProvider
        value={{
          lowStockThreshold: asNumber(settings.low_stock_threshold, 5),
          freeShippingOver: asNumber(settings.free_shipping_over, 0),
          currency: settings.currency || 'USD',
          supportEmail: settings.support_email,
          supportPhone: settings.support_phone,
        }}
      >
      <CountryProvider rates={rates} zones={zones}>
      <StoreProvider>
        {/*
          The once-per-session splash. The inline script runs before the splash markup is parsed
          and hides it (data-splash="seen") when this session has had it or motion is reduced.
        */}
        <script dangerouslySetInnerHTML={{ __html: SPLASH_BOOT }} />
        <Splash />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-sm focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>

        <div className="relative z-10 flex min-h-screen flex-col">
          {/*
            The promotion's countdown strip while a promoted code is ending; otherwise Friday 5%.
            Both are decided in the visitor's browser, so a cached page never shows either late.
          */}
          <PromoStrip promo={promo} title={promoTitle}>
            <FridayBanner />
          </PromoStrip>
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </div>

        <CartDrawer />
        <SearchDialog />
        {/* Promo first: its effect claims the visit before the other two look. */}
        <PromoPopup promo={promo} title={promoTitle} shots={promoShots} />
        <ExitCapture />
        <RestockAlertsModal />
        {/* Live chat (Chatwoot); the Telegram button until its token is set. */}
        <ChatwootWidget />
        <WhatsappWidget />
        {/* Cards rise into place as they scroll in (anything marked data-reveal). */}
        <ScrollReveal />
        {/* Phones: the app-style bottom navigation. */}
        <TabBar />
        {/*
          Storefront only, and only when the analytics_enabled setting is on. It sends a path
          and a referrer host to /api/track, which sets a random first-party token: no IP is
          stored, and nothing here identifies a person. The admin is outside this layout, so
          administrative browsing is never counted as traffic.
        */}
        {asBoolean(settings.analytics_enabled) && <VisitTracker />}
      </StoreProvider>
      </CountryProvider>
      </SettingsProvider>
    </CatalogueProvider>
  );
}
