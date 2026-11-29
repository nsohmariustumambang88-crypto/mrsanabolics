/*
  Reference ("was") prices on the storefront.

  The selling prices are the store's real prices. The compare-at ("was") prices are a different
  matter: the seed set a group's third listing 15% above its price, and nobody was ever charged
  that figure. The owner has confirmed the selling prices, not these reference prices. A struck-through price, a "−15%"
  badge or a "save $8" line built on it states a saving that never existed, which is a misleading
  price claim (and, under the EU Omnibus rules, a reference price has to be the lowest actually
  charged in the previous 30 days). The store's standing rule is: no strikethrough prices.

  So the storefront reads compare-at prices only through this function, and it returns nothing
  while SHOW_REFERENCE_PRICES is false. The column and the admin editor are untouched: when real
  reference prices are recorded, flip the switch and every surface comes back at once.

  SWITCHED ON 29 November 2026, at the owner's direction, for a real markdown: every product's
  price was cut by $5 and its compare-at price set to the price it had been selling at
  (scripts/markdown.mjs, which keeps a backup of the prices it replaced). The 39 invented
  compare-at prices from the seed were overwritten, so every struck-through figure is a price that
  was actually charged. When the sale ends, run the script's restore, which puts the old prices
  back and clears the compare-at prices, or set this to false. Under the EU Omnibus rule a "was"
  price must be the lowest charged in the previous 30 days, so a markdown left running for months
  slowly turns into a claim nobody can back.
*/
export const SHOW_REFERENCE_PRICES = true;

export function referencePrice(product: { price: number; compareAtPrice?: number | null }): number | null {
  if (!SHOW_REFERENCE_PRICES) return null;
  const was = product.compareAtPrice;
  return was != null && was > product.price ? was : null;
}
