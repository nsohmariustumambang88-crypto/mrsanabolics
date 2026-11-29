/*
  The stock mix the owner chose on 29 November 2026: "5 left" on some products, "7 left" on
  others, and 25 ("In stock") on the rest, to encourage purchases.

    node --env-file=.env scripts/stock-mix.mjs            # dry run: the split, writes nothing
    node --env-file=.env scripts/stock-mix.mjs --apply    # set the counts and the threshold

  The split is fixed by each product's slug (Postgres hashtext), so a re-run gives every product
  the same number: about 10% at 5, 15% at 7, 75% at 25. --apply first saves every product's
  current stock to backups/stock-<time>.json (gitignored), and sets the `low_stock_threshold`
  setting to 7, because at the default of 5 a product with 7 would still say "In stock".

  Recorded so the choice stays an informed one (see CLAUDE.md, "Stock counts are set, not
  counted"): these are not counted stock. Orders do not reduce stock, so a "5 left" stays 5 after
  any number of sales, and US (FTC), UK and EU consumer rules treat an invented "only X left" as
  a misleading claim. The product page caps the quantity a shopper can choose at the count.

  Storefront pages are kept for a week, so the counts appear with the next deploy, or after any
  Settings save in the admin.
*/
import { mkdirSync, writeFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';

const apply = process.argv.includes('--apply');
const THRESHOLD = '7';
const BUCKET = `abs(hashtext(slug)) % 20`;
const NEW_COUNT = `case when ${BUCKET} < 2 then 5 when ${BUCKET} < 5 then 7 else 25 end`;
const prisma = new PrismaClient();

try {
  const split = await prisma.$queryRawUnsafe(
    `select ${NEW_COUNT} as count, count(*)::int as products from products group by 1 order by 1`
  );
  console.log('New split:', split.map((s) => `${s.products} products at ${s.count}`).join(', '));

  if (!apply) {
    console.log('Dry run: nothing written. Add --apply to make the change.');
  } else {
    const rows = await prisma.product.findMany({ select: { id: true, slug: true, stockCount: true, inStock: true } });
    mkdirSync('backups', { recursive: true });
    const file = `backups/stock-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    writeFileSync(file, JSON.stringify(rows, null, 1));
    console.log(`Backup of every current stock count: ${file}`);

    /* Only products that are in stock now: an item marked out of stock stays out of stock. */
    const done = await prisma.$executeRawUnsafe(
      `update products set "stockCount" = ${NEW_COUNT} where "inStock" = true`
    );
    console.log(`Stock set on ${done} in-stock products.`);

    await prisma.siteSetting.upsert({
      where: { key: 'low_stock_threshold' },
      create: { key: 'low_stock_threshold', value: THRESHOLD, updatedBy: 'scripts/stock-mix.mjs' },
      update: { value: THRESHOLD, updatedBy: 'scripts/stock-mix.mjs' },
    });
    console.log(`Low stock threshold set to ${THRESHOLD}, so 5 and 7 both show "N left".`);
  }
} finally {
  await prisma.$disconnect();
}
