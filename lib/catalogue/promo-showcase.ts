import { excludedFromMarketing } from '@/lib/automation/jobs';
import type { Product } from '@/lib/types';

/*
  The pack shots the promotion shows (the popup and the home page band).

  Best sellers from the injectables and the orals, taken in turn so the row mixes vials and
  tablets, one per compound so it never shows three of the same thing, photographed and in
  stock, and never a product the marketing emails leave out (excludedFromMarketing: the
  prescription medicines and the sexual-health category). Catalogue order throughout, so the
  server and every cached page pick the same three.
*/

export type PromoShot = { name: string; slug: string; image: string };

const SHOWCASE_CATEGORIES = ['injectables', 'orals', 'injectables'];

export function promoShowcase(products: Product[], count = 3): PromoShot[] {
  const usable = products.filter(
    (p) =>
      p.inStock &&
      typeof p.images[0] === 'string' &&
      p.images[0].startsWith('mranabolics/library/') &&
      !excludedFromMarketing({ name: p.name, categorySlug: p.categorySlug, group: p.subcategoryName ?? null })
  );
  const ranked = [...usable.filter((p) => p.isBestSeller), ...usable.filter((p) => !p.isBestSeller)];

  const shots: PromoShot[] = [];
  const groups = new Set<string>();
  const taken = new Set<string>();
  const take = (p: Product) => {
    shots.push({ name: p.name, slug: p.slug, image: p.images[0] });
    groups.add(p.subcategory ?? p.slug);
    taken.add(p.id);
  };

  for (const category of SHOWCASE_CATEGORIES) {
    if (shots.length >= count) break;
    const next = ranked.find(
      (p) => p.categorySlug === category && !taken.has(p.id) && !groups.has(p.subcategory ?? p.slug)
    );
    if (next) take(next);
  }
  /* A thin catalogue: fill from whatever is left rather than show a short row. */
  for (const p of ranked) {
    if (shots.length >= count) break;
    if (!taken.has(p.id) && !groups.has(p.subcategory ?? p.slug)) take(p);
  }
  return shots;
}
