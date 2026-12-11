import 'server-only';

import { prisma } from '@/lib/prisma';
import { SITE } from '@/lib/site';
import { advertisedDiscount } from '@/lib/discounts';
import { recordActivity } from '@/lib/crm/contacts';
import { weeklyOfferActiveAt } from '@/lib/offers/weekly-offer';
import { excludedFromMarketing, periodOf } from '@/lib/automation/jobs';
import { fridayOfferEmail, type FridayBasketLine, type FridayCard } from '@/lib/automation/templates';
import { RESTORE_DAYS, hashRestoreToken, priceLines, restoreTokenFor, type BasketLine } from '@/lib/basket';
import type { JobContext } from '@/lib/automation/run';

/*
  The Friday 5% email: one marketing email a week to every subscriber, while Friday 5% runs.
  Built 11 December 2026 at the owner's request ("our friday off campaign emails … for emails to
  subscribers, unpaid orders, even basket left").

  It sends nothing unless Friday 5% is running at the moment of the run (the
  `friday_offer_enabled` switch AND the Friday window, lib/offers/weekly-offer.ts), so switching
  the offer off stops the email too. The daily timer runs it on Fridays only, straight after the
  unpaid order reminders (09:00–10:00 New York, inside the window).

  Who gets it, and what they see:
  - every SUBSCRIBED subscriber; the sender re-checks consent, adds their unsubscribe link and the
    postal address, and allows one marketing email a day per person;
  - NOT a subscriber with an unpaid order (NEW) from the last 7 days: their order was priced
    without the 5%, and its own reminders (transactional) are what they need;
  - someone who left a basket at the checkout in the last 14 days and has not ordered since sees
    their own in-stock products (excluded medicines left out), with "Restore my basket" when their
    basket reminder already made a working link; nothing here creates or moves a restore link, so
    the basket reminders' own sequence is untouched;
  - everyone else sees four injectables and orals flagged deal or best seller, a different four
    each week, one per compound;
  - a first-time buyer (no paid order) who has not used WELCOME15 is reminded of it, only while it
    is live at 15% with no condition.
  Each person is one EmailLog key per Friday (friday:<subscriberId>:<New York date>), so nobody
  gets it twice. Contacts and customers who never subscribed are never sent it: holding a basket
  or an order is not consent.
*/

const DAY = 86_400_000;
const BASKET_DAYS = 14;
const UNPAID_DAYS = 7;
const OFFER_CODE = 'WELCOME15';
const FEATURED = 4;
/** The weekly picks come from the core of the shop only: no syringes, water, kits or medicines. */
const FEATURED_CATEGORIES = ['injectables', 'orals'];

/** Four products for this week: rotating through the pool by week, one per compound group. */
export async function fridayFeatured(now: Date): Promise<FridayCard[]> {
  const rows = await prisma.product.findMany({
    where: {
      inStock: true,
      OR: [{ isDeal: true }, { isBestSeller: true }],
      category: { slug: { in: FEATURED_CATEGORIES } },
      NOT: { images: { isEmpty: true } },
    },
    select: { slug: true, name: true, price: true, images: true, subcategoryName: true, brand: { select: { name: true } }, category: { select: { slug: true } } },
    orderBy: { slug: 'asc' },
  });
  const pool = rows.filter((p) => !excludedFromMarketing({ name: p.name, categorySlug: p.category?.slug, group: p.subcategoryName }));
  if (!pool.length) return [];
  const week = Math.floor(now.getTime() / (7 * DAY));
  /* A step that shares no factor with the pool size visits every product before repeating. */
  const step = [7, 11, 13, 17, 19, 23].find((n) => pool.length % n !== 0) ?? 1;
  const picked: typeof pool = [];
  const groups = new Set<string>();
  for (let i = 0; picked.length < FEATURED && i < pool.length; i += 1) {
    const p = pool[(week * FEATURED * step + i * step) % pool.length];
    const group = p.subcategoryName ?? p.slug;
    if (groups.has(group)) continue;
    groups.add(group);
    picked.push(p);
  }
  return picked.map((p) => ({ slug: p.slug, name: p.name, brand: p.brand?.name ?? '', image: p.images[0] ?? '', price: Number(p.price) }));
}

export async function fridayOfferJob(ctx: JobContext): Promise<void> {
  if (!(await weeklyOfferActiveAt(ctx.now))) {
    ctx.count('skipped: Friday 5% is not running now');
    return;
  }
  const now = ctx.now.getTime();
  const period = periodOf(ctx.now);

  const subscribers = await prisma.subscriber.findMany({
    where: { status: 'SUBSCRIBED' },
    orderBy: { createdAt: 'asc' },
    select: { id: true, email: true, contactId: true, contact: { select: { name: true } } },
  });
  const contactIds = subscribers.map((s) => s.contactId).filter((id): id is string => Boolean(id));

  /* Everything about these people in four reads, so the run spends its time sending. */
  const [orders, redemptions, baskets, featured, live] = await Promise.all([
    prisma.order.findMany({ where: { contactId: { in: contactIds } }, select: { contactId: true, status: true, createdAt: true } }),
    prisma.discountRedemption.findMany({ where: { contactId: { in: contactIds }, discount: { code: OFFER_CODE } }, select: { contactId: true } }),
    prisma.basket.findMany({
      where: {
        itemCount: { gt: 0 },
        orderedAt: null,
        visitor: { contactId: { in: contactIds } },
        OR: [
          { checkoutAt: { gte: new Date(now - BASKET_DAYS * DAY) } },
          { checkoutAt: null, createdAt: { gte: new Date(now - BASKET_DAYS * DAY) } },
        ],
      },
      select: { id: true, items: true, createdAt: true, remindedAt: true, restoreTokenHash: true, visitor: { select: { contactId: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    fridayFeatured(ctx.now),
    advertisedDiscount(OFFER_CODE).catch(() => null),
  ]);
  const welcomeLive = Boolean(live && live.headline === '15% off' && !live.condition);
  const redeemed = new Set(redemptions.map((r) => r.contactId));

  for (const sub of subscribers) {
    if (!ctx.canSend()) {
      ctx.count('left for next run');
      continue;
    }
    const cid = sub.contactId;
    const theirOrders = cid ? orders.filter((o) => o.contactId === cid) : [];
    if (theirOrders.some((o) => o.status === 'NEW' && now - o.createdAt.getTime() < UNPAID_DAYS * DAY)) {
      ctx.count('skipped: has an unpaid order (its reminders cover it)');
      continue;
    }

    /* Their latest basket that did not become an order, from any device. */
    let basket: { lines: FridayBasketLine[]; restoreUrl: string | null } | null = null;
    const saved = cid
      ? baskets.find((b) => b.visitor.contactId === cid && !theirOrders.some((o) => o.createdAt >= b.createdAt))
      : undefined;
    if (saved) {
      const priced = await priceLines(((saved.items as unknown as BasketLine[]) ?? []).map((l) => ({ productId: l.productId, quantity: l.quantity })));
      const rows = await prisma.product.findMany({
        where: { id: { in: priced.map((l) => l.productId) }, inStock: true },
        select: { id: true, name: true, subcategoryName: true, category: { select: { slug: true } } },
      });
      const allowed = new Set(
        rows.filter((p) => !excludedFromMarketing({ name: p.name, categorySlug: p.category?.slug, group: p.subcategoryName })).map((p) => p.id)
      );
      const lines = priced
        .filter((l) => allowed.has(l.productId))
        .map((l) => ({ slug: l.slug, name: l.name, brand: l.brand, image: l.image, price: l.price, quantity: l.quantity }));
      if (lines.length) {
        /* Only a link the basket reminder already made and that still works (restoreBasket's rules). */
        let restoreUrl: string | null = null;
        try {
          const token = restoreTokenFor(saved.id);
          const fresh = saved.remindedAt && now - saved.remindedAt.getTime() < RESTORE_DAYS * DAY;
          if (fresh && saved.restoreTokenHash === hashRestoreToken(token)) restoreUrl = `${SITE.url}/basket/restore?token=${token}`;
        } catch {
          restoreUrl = null;
        }
        basket = { lines, restoreUrl };
      }
    }

    const paid = theirOrders.some((o) => o.status !== 'NEW' && o.status !== 'CANCELLED');
    const welcomeCode = welcomeLive && !paid && !(cid && redeemed.has(cid)) ? OFFER_CODE : null;
    const name = (sub.contact?.name ?? '').trim().split(/\s+/)[0] ?? '';
    const firstName = name.length > 1 && name.length < 20 && !name.includes('@') ? name : '';
    const email = fridayOfferEmail({ firstName, basket, featured, welcomeCode });

    const outcome = await ctx.send({
      key: `friday:${sub.id}:${period}`,
      job: 'friday-offer',
      kind: 'MARKETING',
      to: sub.email,
      subject: email.subject,
      html: email.html,
      subscriberId: sub.id,
      contactId: cid,
    });
    const extras = [basket ? 'with their basket' : null, welcomeCode ? 'with WELCOME15' : null].filter(Boolean).join(', ');
    if (outcome.status === 'dry-run') ctx.count(`would send${extras ? ` (${extras})` : ''}`);
    if (outcome.status === 'sent') {
      if (extras) ctx.count(`sent ${extras}`);
      if (cid) {
        await recordActivity(prisma, {
          contactId: cid,
          type: 'MESSAGE_RECORDED',
          summary: `Emailed the Friday 5% email${basket ? `, showing their saved basket (${basket.lines.length} product${basket.lines.length === 1 ? '' : 's'})` : ''}${welcomeCode ? ', with the WELCOME15 reminder' : ''}.`,
        }).catch(() => {});
      }
    }
  }
}
