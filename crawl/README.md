# Asking Google for mrsanabolics.com pages

The lists here were rebuilt on 2 December 2026 from the live sitemap and the Search Console
performance export (last 3 months). Every address is **www**. The bare `mrsanabolics.com` only
redirects to `www`; Google was showing 83 pages under both hosts, so do not test or submit
bare addresses.

## Where things stand

- Search Console property: **Domain** `mrsanabolics.com`, verified by the TXT record, which is now
  at **Hostinger** (nameservers `atlas` and `hyperion.dns-parking.com`; the Vercel pair was
  removed on 29 November 2026).
- Sitemap: `https://www.mrsanabolics.com/sitemap.xml` (967 addresses, generated live from the
  database). It is the only sitemap that should be listed under Sitemaps.
- Crawler rules: `https://www.mrsanabolics.com/robots.txt`.

## Request indexing by hand

URL Inspection takes one address at a time, about 10 a day. Each live test loads the page from
the server and counts against the Vercel allowance, so never run them in bulk.

1. [`priority-urls.txt`](priority-urls.txt): 77 pages, first. The strongest compound pages that
   Google also showed under the bare host, then the home page and the shop (14), then, added on
   7 December 2026, the 21 products and three compound pages created on 6 December from demand
   research, most searched first, Supermed 10 (moved to the new Superdrol page), and five
   existing shop pages that changed with them. Added on 11 December 2026 (from line 45), to be
   requested only once that day's deploy is live: the seven listings corrected from their pack
   photographs, the four shop pages they moved between (Raloxifene appears a second time
   because it changed again), then the other 22 product pages that got a note on 8 December,
   Testosterone E 300 first.
2. [`compound-urls.txt`](compound-urls.txt): the 38 compound pages, over the following days.
3. [`all-urls.txt`](all-urls.txt): the 189 essential pages, in this order: standing pages (9),
   categories (9), compound pages (38), translated pages (88), journal articles (16), and the 29
   products Search Console shows the most clicks and impressions for (the old Beltropin 100
   listing was removed on 3 December 2026 and now forwards to the Beltropin kit).

Products and manufacturer pages are left to the sitemap. Requesting them by hand does not make
Google index 790 similar pages sooner.

## Regenerating

```bash
curl -s https://www.mrsanabolics.com/sitemap.xml |
  grep -oE "<loc>[^<]+</loc>" | sed -E "s#</?loc>##g" > /tmp/live-urls.txt
```

Compound pages match `/shop/<category>/<compound>` and categories `/shop/<category>`. The 30
products come from Search Console → Performance → Pages, sorted by clicks then impressions.

`title-test.csv` belongs to a separate product title test and is not a request list.
