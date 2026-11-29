/*
  The $5 markdown on every product (owner's direction, 29 November 2026).

    node --env-file=.env scripts/markdown.mjs            # dry run: what would change, writes nothing
    node --env-file=.env scripts/markdown.mjs --apply    # cut every price by $5, old price struck through
    node --env-file=.env scripts/markdown.mjs --restore  # end the sale: old prices back, no strikethrough

  --apply first saves every product's price and compare-at price to backups/markdown-<time>.json
  (gitignored), then in ONE statement sets compareAtPrice = price and price = price - 5. The
  struck-through figure is therefore the price the product was actually selling at, which is what
  makes it an honest "was" price (lib/pricing.ts). The 39 compare-at prices the seed invented are
  overwritten in the same statement.

  It refuses to apply twice: if most products already sit exactly $5 under their compare-at
  price, the markdown is live and a second run would take $10 off.

  --restore reverses it for every product still at the markdown (compare-at exactly $5 above the
  price): the price goes back to the compare-at figure and the compare-at price is cleared.
  A product whose price somebody changed by hand since is left alone and listed.

  Storefront pages are kept for a week, so the new prices appear on the site with the next
  deploy, or after any Settings save in the admin (which refreshes the whole storefront).
  Checkout prices from the database at once either way.
*/
import { mkdirSync, writeFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';

const CUT = 5;
const mode = process.argv.includes('--apply') ? 'apply' : process.argv.includes('--restore') ? 'restore' : 'dry';
const prisma = new PrismaClient();

try {
  const rows = await prisma.product.findMany({
    select: { id: true, slug: true, name: true, price: true, compareAtPrice: true },
    orderBy: { price: 'asc' },
  });
  const num = (d) => (d == null ? null : Number(d));
  const atMarkdown = rows.filter((r) => num(r.compareAtPrice) != null && Math.abs(num(r.compareAtPrice) - num(r.price) - CUT) < 0.001);
  console.log(`${rows.length} products; ${atMarkdown.length} already exactly $${CUT} under their compare-at price.`);

  if (mode === 'restore') {
    if (atMarkdown.length === 0) {
      console.log('Nothing to restore.');
    } else {
      const done = await prisma.$executeRawUnsafe(
        `update products set price = "compareAtPrice", "compareAtPrice" = null
         where "compareAtPrice" is not null and abs("compareAtPrice" - price - ${CUT}) < 0.001`
      );
      console.log(`Restored ${done} products to their previous price, strikethrough cleared.`);
      const left = rows.length - atMarkdown.length;
      if (left) console.log(`${left} products were not at the markdown (changed by hand?) and were left as they are.`);
    }
  } else {
    if (atMarkdown.length > rows.length / 2) {
      console.log('The markdown is already live. Refusing to apply it again (that would take $10 off).');
      process.exitCode = 1;
    } else {
      const tooCheap = rows.filter((r) => num(r.price) <= CUT);
      if (tooCheap.length) {
        console.log(`Refusing: ${tooCheap.length} products cost $${CUT} or less: ${tooCheap.map((r) => r.name).join(', ')}`);
        process.exitCode = 1;
      } else {
        const sample = [rows[0], rows[Math.floor(rows.length / 2)], rows[rows.length - 1]];
        for (const r of sample) {
          console.log(`  ${r.name}: $${num(r.price).toFixed(2)} -> $${(num(r.price) - CUT).toFixed(2)}, was-price $${num(r.price).toFixed(2)}`);
        }
        const biggest = rows[0];
        console.log(`Largest share off: ${biggest.name}, ${Math.round((CUT / num(biggest.price)) * 100)}%.`);

        if (mode === 'apply') {
          mkdirSync('backups', { recursive: true });
          const file = `backups/markdown-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
          writeFileSync(
            file,
            JSON.stringify(rows.map((r) => ({ id: r.id, slug: r.slug, price: num(r.price), compareAtPrice: num(r.compareAtPrice) })), null, 1)
          );
          console.log(`Backup of every current price: ${file}`);
          const done = await prisma.$executeRawUnsafe(
            `update products set "compareAtPrice" = price, price = price - ${CUT} where price > ${CUT}`
          );
          console.log(`Applied: ${done} products now $${CUT} cheaper, with the previous price struck through.`);
        } else {
          console.log('Dry run: nothing written. Add --apply to make the change.');
        }
      }
    }
  }
} finally {
  await prisma.$disconnect();
}
