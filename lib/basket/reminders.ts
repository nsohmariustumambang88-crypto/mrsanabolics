import 'server-only';

import { prisma } from '@/lib/prisma';
import { SITE } from '@/lib/site';
import { advertisedDiscount } from '@/lib/discounts';
import { recordActivity } from '@/lib/crm/contacts';
import { basketReminderSubject, renderBasketReminderHTML, type BasketReminderStep } from '@/lib/email/basket-reminder';
import { hashRestoreToken, priceLines, restoreTokenFor, type BasketLine } from '@/lib/basket';
import { excludedFromMarketing } from '@/lib/automation/jobs';
import { UNSUBSCRIBE_PLACEHOLDER } from '@/lib/automation/templates';
import type { JobContext } from '@/lib/automation/run';

/*
  Basket reminders: up to THREE emails to a subscriber who left items in their basket (the owner's
  decision, 5 December 2026; it was one). Marketing, so they go through the automation's sender
  (lib/automation/sender.ts), which re-checks consent at send time, adds the subscriber's own
  unsubscribe link with one-click List-Unsubscribe, adds the postal address and refuses to send
  without one, and allows one marketing email a day per person.

  When, counted from the moment the shopper left the checkout (Basket.checkoutAt):
  - reminder 1 the same day, at the first daily run at least 2 hours later. The timer runs once a
    day (15:00–16:00 Lagos), so a basket left after about 13:00 Lagos gets it the next afternoon;
  - reminder 2 from 2 days;
  - reminder 3, "the last reminder", from 5 days;
  each only after the one before it was sent, and at least MIN_GAP after it. Nothing after 14 days.
  A basket reminded under the old one-email schedule (its email said "We send this once") gets
  no more: those carry a random restore token, the new ones restoreTokenFor(basket.id).

  Who gets them — every condition, checked here, not in a query someone might loosen:
  - no order came from the basket (Basket.orderedAt), and the person has not ordered since it was
    made, from any device;
  - the browser is linked to a Contact whose Subscriber is SUBSCRIBED. Holding a basket is not
    consent; subscribing is;
  - one basket at a time per person: a first reminder is not sent while the same person had a
    reminder about another basket in the last PER_PERSON_DAYS;
  - at least one line is still in stock and allowed in marketing email (lib/automation/jobs:
    the excluded prescription medicines and the sexual-health category are left out).

  Each reminder is one EmailLog key (basket:<id>, basket:<id>:2, basket:<id>:3), so none goes twice.
  The WELCOME15 block appears only for someone with no paid order who has not redeemed it, and
  only while the code is live at 15% with no condition — the email states that figure.

  Run by the daily timer through lib/automation/run.ts (switch: basket_reminders_enabled).
*/

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** How long after leaving the checkout reminder 1, 2 and 3 are due. */
const DUE_AT = [2 * HOUR, 2 * DAY, 5 * DAY] as const;
/** Never two reminders about one basket closer than this (the timer fires anywhere in its hour). */
const MIN_GAP = 20 * HOUR;
const MAX_AGE = 14 * DAY;
const PER_PERSON_DAYS = 7;
const OFFER_CODE = 'WELCOME15';
const STEPS = [1, 2, 3] as const;

/** basket:<id> for the first (the key the one-email schedule used), basket:<id>:<n> after. */
export function basketReminderKey(basketId: string, step: BasketReminderStep): string {
  return step === 1 ? `basket:${basketId}` : `basket:${basketId}:${step}`;
}

export async function basketRemindersJob(ctx: JobContext): Promise<void> {
  const now = ctx.now.getTime();
  const dueFrom = new Date(now - DUE_AT[0]);
  const oldest = new Date(now - MAX_AGE);
  const baskets = await prisma.basket.findMany({
    where: {
      itemCount: { gt: 0 },
      orderedAt: null,
      visitor: { contactId: { not: null } },
      ...(ctx.only?.basketIds ? { id: { in: ctx.only.basketIds } } : {}),
      /* Baskets have been saved only at the checkout since 27 November 2026, so checkoutAt is
         when the shopper left; an older row without it is timed from when it was made. */
      OR: [
        { checkoutAt: { lte: dueFrom, gte: oldest } },
        { checkoutAt: null, createdAt: { lte: dueFrom, gte: oldest } },
      ],
    },
    select: {
      id: true,
      items: true,
      createdAt: true,
      checkoutAt: true,
      remindedAt: true,
      restoreTokenHash: true,
      visitor: {
        select: {
          contact: {
            select: { id: true, name: true, email: true, subscriber: { select: { id: true, status: true } } },
          },
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  const live = await advertisedDiscount(OFFER_CODE).catch(() => null);
  const offerLive = Boolean(live && live.headline === '15% off' && !live.condition);

  for (const basket of baskets) {
    if (!ctx.canSend()) {
      ctx.count('left for next run');
      continue;
    }
    const contact = basket.visitor.contact;
    if (!contact) {
      ctx.count('skipped: no contact');
      continue;
    }
    if (contact.subscriber?.status !== 'SUBSCRIBED') {
      ctx.count('skipped: not subscribed');
      continue;
    }
    const orderedSince = await prisma.order.count({ where: { contactId: contact.id, createdAt: { gte: basket.createdAt } } });
    if (orderedSince > 0) {
      ctx.count('skipped: ordered since');
      continue;
    }

    /* Where this basket's sequence stands. PENDING counts as sent: the sender claimed it and may
       have reached Resend before the run died, and it never sends that key again anyway. */
    const keys = STEPS.map((s) => basketReminderKey(basket.id, s));
    const logs = await prisma.emailLog.findMany({
      where: { key: { in: keys } },
      select: { key: true, status: true, attempts: true, sentAt: true, createdAt: true },
    });
    if (logs.some((l) => l.status === 'FAILED' && l.attempts >= 3)) {
      ctx.count('skipped: refused three times');
      continue;
    }
    const sentAt = (step: BasketReminderStep): number | null => {
      const log = logs.find((l) => l.key === basketReminderKey(basket.id, step) && (l.status === 'SENT' || l.status === 'PENDING'));
      return log ? (log.sentAt ?? log.createdAt).getTime() : null;
    };
    const done = STEPS.filter((s) => sentAt(s) !== null).length;
    if (done >= STEPS.length) {
      ctx.count('skipped: all three reminders sent');
      continue;
    }
    const token = restoreTokenFor(basket.id);
    const tokenHash = hashRestoreToken(token);
    if (done > 0 && basket.restoreTokenHash !== tokenHash) {
      ctx.count('skipped: reminded once under the old one-email schedule');
      continue;
    }
    const step = STEPS[done];
    const base = (basket.checkoutAt ?? basket.createdAt).getTime();
    if (now - base < DUE_AT[done]) {
      ctx.count(`skipped: reminder ${step} not due yet`);
      continue;
    }
    const previousAt = done > 0 ? sentAt(STEPS[done - 1]) : null;
    if (previousAt !== null && now - previousAt < MIN_GAP) {
      ctx.count(`skipped: reminder ${done} less than a day ago`);
      continue;
    }
    if (step === 1) {
      const otherBasket = await prisma.basket.count({
        where: {
          id: { not: basket.id },
          visitor: { contactId: contact.id },
          remindedAt: { gte: new Date(now - PER_PERSON_DAYS * DAY) },
        },
      });
      if (otherBasket > 0) {
        ctx.count('skipped: reminded about another basket this week');
        continue;
      }
    }

    const saved = (basket.items as unknown as BasketLine[]) ?? [];
    const priced = await priceLines(saved.map((l) => ({ productId: l.productId, quantity: l.quantity })));
    const rows = await prisma.product.findMany({
      where: { id: { in: priced.map((l) => l.productId) }, inStock: true },
      select: { id: true, name: true, subcategoryName: true, category: { select: { slug: true } } },
    });
    const allowed = new Set(
      rows
        .filter((p) => !excludedFromMarketing({ name: p.name, categorySlug: p.category?.slug, group: p.subcategoryName }))
        .map((p) => p.id)
    );
    const lines = priced.filter((l) => allowed.has(l.productId));
    if (lines.length === 0) {
      ctx.count('skipped: nothing in stock that may be emailed');
      continue;
    }

    const paid = await prisma.order.count({ where: { contactId: contact.id, status: { notIn: ['NEW', 'CANCELLED'] } } });
    const usedOffer = await prisma.discountRedemption.count({ where: { contactId: contact.id, discount: { code: OFFER_CODE } } });
    const offer = offerLive && paid === 0 && usedOffer === 0;

    const firstName = (contact.name ?? '').trim().split(/\s+/)[0] ?? '';
    const html = renderBasketReminderHTML({
      step,
      firstName: firstName.length > 1 && firstName.length < 20 && !firstName.includes('@') ? firstName : '',
      lines,
      restoreUrl: `${SITE.url}/basket/restore?token=${token}`,
      unsubscribeUrl: UNSUBSCRIBE_PLACEHOLDER,
      offer,
      reachedCheckout: Boolean(basket.checkoutAt),
    });
    const message = {
      key: basketReminderKey(basket.id, step),
      job: 'basket-reminders',
      kind: 'MARKETING' as const,
      to: contact.email,
      subject: basketReminderSubject(lines, offer, step),
      html,
      contactId: contact.id,
      subscriberId: contact.subscriber?.id ?? null,
    };

    if (ctx.dryRun) {
      const outcome = await ctx.send(message);
      if (outcome.status === 'dry-run') ctx.count(`would send reminder ${step}${offer ? ', with WELCOME15' : ''}`);
      continue;
    }

    /* Claim the basket before sending (compare-and-set on remindedAt), so two overlapping runs
       cannot both mail it. remindedAt is the latest reminder: the restore link works 30 days
       from it, and the one-basket-at-a-time rule reads it. */
    const claimed = await prisma.basket.updateMany({
      where: { id: basket.id, remindedAt: basket.remindedAt },
      data: { remindedAt: new Date(), restoreTokenHash: tokenHash },
    });
    if (claimed.count === 0) {
      ctx.count('skipped: claimed by another run');
      continue;
    }

    const outcome = await ctx.send(message);
    if (outcome.status !== 'sent') {
      /* Released for another day only when the reason passes (refused by Resend, the run's cap,
         already had a marketing email today). Kept claimed when it never will: unsubscribed since,
         no valid address, already sent, or refused three times. Never retried within this run. */
      const reason = outcome.status === 'skipped' ? outcome.reason : '';
      const temporary =
        outcome.status === 'failed' || reason === 'cap reached' || reason === 'already had a marketing email today' || reason.startsWith('postal address');
      if (temporary) {
        await prisma.basket.update({
          where: { id: basket.id },
          data: { remindedAt: basket.remindedAt, restoreTokenHash: done === 0 ? null : basket.restoreTokenHash },
        });
      }
      continue;
    }

    ctx.count(`reminder ${step} sent`);
    const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
    await recordActivity(prisma, {
      contactId: contact.id,
      type: 'MESSAGE_RECORDED',
      summary: `Emailed basket reminder ${step} of 3: ${lines.length} product${lines.length === 1 ? '' : 's'}, $${subtotal.toFixed(2)}${offer ? ', with the WELCOME15 offer' : ''}.`,
      detail: lines.map((l) => `${l.quantity} × ${l.name}`).join('\n'),
    }).catch(() => {});
  }
}
