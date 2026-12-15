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

1. [`priority-urls.txt`](priority-urls.txt): 106 pages, first, each listed once, in ten groups
   under `#` headings, most important first (rearranged 14 December 2026):
   - the seven new compound guides;
   - the four articles whose payment wording changed on 14 December, and `/faq`;
   - the 17 shop pages that changed that day: they now link a guide, or had listings moved in
     or out (request them again even if they were done before);
   - the home page and `/shop`;
   - the other compound pages and the four category pages from the earlier lists;
   - products: the ten changed on 14 December (four corrected from their photographs, six that
     took over from the deleted duplicates, whose old addresses redirect and are not listed),
     the 21 added on 6 December from demand research plus Supermed 10 (refiled that day), the seven corrected on 11 December, and
     the 22 that got a shop note on 8 December.

   Translated copies of the changed pages are left to the sitemap: only a link changed.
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
