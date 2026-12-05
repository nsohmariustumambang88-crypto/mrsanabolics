import 'server-only';

import { prisma } from '@/lib/prisma';
import { SITE } from '@/lib/site';
import { paymentMethodFromNotes, parseCryptoNote } from '@/lib/checkout/order-notes';
import { cashAppDetails, proofToken } from '@/lib/checkout/cashapp';
import { CRYPTO_DETECTED_EVENT, UNPAID_CANCEL_EVENT, legacyCryptoDueAt } from '@/lib/orders/payment-deadline';
import { discountLabel } from '@/lib/offers/friday';
import { unpaidReminderEmail } from '@/lib/automation/templates';
import type { JobContext } from '@/lib/automation/run';

/*
  Unpaid order reminders. Transactional: about an order the person placed, so they go to
  non-subscribers too, carry no offer and no sales content, and need no postal address.

  Who gets one, all checked here:
  - a STOREFRONT order: its notes say how it is being paid (crypto, Cash App, bank transfer), and
    its "created" event has no staff member on it (an order typed in at /admin/orders/new records
    who typed it, and staff notes are free text that could read like a checkout's);
  - still NEW: not confirmed (paid), not cancelled;
  - between 2 hours and 7 days old. Over 7 days is skipped (decided at launch, and NOWPayments
    expires an unpaid crypto payment at 7 days anyway);
  - not a Cash App order with a screenshot uploaded (staff are checking it);
  - not a crypto order NOWPayments has already seen a payment for, nor one whose payment has
    expired, nor one that never got a payment address;
  - at most THREE per order (the owner's decision, 5 December 2026; it was two): the first the
    same day, at the first daily run at least 2 hours after the order; the second from 2 days; the
    third, "the last reminder", from 5 days. The timer runs once a day (15:00–16:00 Lagos), so an
    order placed after about 13:00 Lagos gets its first one the next afternoon. Each reminder
    needs the one before it actually sent (decision B, 27 November 2026: never open with "the last
    reminder") and at least MIN_GAP after it. Each is one EmailLog key, so none can go twice.
  - an order whose second reminder went out under the old two-reminder schedule was told then that
    it was the last one, so it gets no third. That email's subject started "Still waiting:".
  - and, just before each send, the order is read again: if it was paid, cancelled or given a
    screenshot while the run was going, nothing is sent.

  This reconciles with the payment deadline of 18–19 November 2026 (lib/orders/payment-deadline):
  that 60-minute countdown is a request on the payment page and cancels nothing; these reminders
  start a day later and also cancel nothing.
*/

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** How old an order must be for reminder 1, 2 and 3: the same day, about 2 days, about 5 days. */
const DUE_AT = [2 * HOUR, 2 * DAY, 5 * DAY] as const;
/** Never two reminders for one order closer than this. Under a day, because Vercel fires the
    daily timer anywhere inside its hour and an exact 24 hours would lose a whole day to minutes. */
const MIN_GAP = 20 * HOUR;
const MAX_AGE = 7 * DAY;
const STEPS = [1, 2, 3] as const;
/** The subject of the old schedule's second and LAST reminder (until 5 December 2026). */
const OLD_LAST_SUBJECT = 'Still waiting:';

export async function unpaidOrdersJob(ctx: JobContext): Promise<void> {
  const now = ctx.now.getTime();
  const orders = await prisma.order.findMany({
    where: {
      status: 'NEW',
      createdAt: { lte: new Date(now - DUE_AT[0]), gte: new Date(now - MAX_AGE) },
      ...(ctx.only?.orderIds ? { id: { in: ctx.only.orderIds } } : {}),
    },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      reference: true,
      createdAt: true,
      notes: true,
      shipName: true,
      subtotal: true,
      shipping: true,
      discountCode: true,
      discountTotal: true,
      total: true,
      contactId: true,
      contact: { select: { email: true, name: true } },
      items: { select: { name: true, quantity: true, lineTotal: true } },
      events: { select: { summary: true, actorEmail: true } },
      _count: { select: { paymentProofs: true } },
    },
  });

  const older = ctx.only ? 0 : await prisma.order.count({ where: { status: 'NEW', createdAt: { lt: new Date(now - MAX_AGE) } } });
  if (older) ctx.count('skipped: over 7 days old', older);

  let cashApp: Awaited<ReturnType<typeof cashAppDetails>> | undefined;

  for (const order of orders) {
    if (!ctx.canSend()) {
      ctx.count('left for next run');
      continue;
    }
    const method = paymentMethodFromNotes(order.notes);
    const typedByStaff = order.events.some((e) => e.summary.startsWith(`Order ${order.reference} created`) && e.actorEmail);
    if ((method !== 'crypto' && method !== 'cashapp' && method !== 'bank_transfer') || typedByStaff) {
      ctx.count('skipped: not a storefront order');
      continue;
    }
    if (order.events.some((e) => e.summary === CRYPTO_DETECTED_EVENT)) {
      ctx.count('skipped: crypto payment already detected');
      continue;
    }
    if (order.events.some((e) => e.summary === UNPAID_CANCEL_EVENT)) {
      ctx.count('skipped: cancelled for time');
      continue;
    }
    if (method === 'cashapp' && order._count.paymentProofs > 0) {
      ctx.count('skipped: Cash App screenshot uploaded');
      continue;
    }
    if (method === 'crypto') {
      if (!parseCryptoNote(order.notes)) {
        ctx.count('skipped: crypto order has no payment address');
        continue;
      }
      if (legacyCryptoDueAt(order.createdAt).getTime() <= now) {
        ctx.count('skipped: crypto payment expired');
        continue;
      }
    }

    const age = now - order.createdAt.getTime();
    /* Decision B: each reminder only after the one before it was really sent, so the third
       ("the last reminder") never comes first. */
    /* PENDING counts as sent: the sender claimed it and may well have reached Resend before the
       run died, and it will never send that key again anyway. */
    const logs = await prisma.emailLog.findMany({
      where: { key: { in: STEPS.map((s) => `unpaid:${order.id}:${s}`) }, status: { in: ['SENT', 'PENDING'] } },
      select: { key: true, sentAt: true, createdAt: true, subject: true },
    });
    const sent = new Map(logs.map((l) => [Number(l.key.split(':').pop()), l]));
    if (sent.get(2)?.subject.startsWith(OLD_LAST_SUBJECT)) {
      ctx.count('skipped: already told "last reminder" (old two-reminder schedule)');
      continue;
    }
    const done = STEPS.filter((s) => sent.has(s)).length;
    if (done >= STEPS.length) {
      ctx.count('skipped: all three reminders sent');
      continue;
    }
    const step = STEPS[done];
    if (age < DUE_AT[done]) {
      ctx.count(`skipped: reminder ${step} not due yet`);
      continue;
    }
    const previous = sent.get(done);
    const previousAt = previous ? (previous.sentAt ?? previous.createdAt).getTime() : null;
    if (previousAt !== null && now - previousAt < MIN_GAP) {
      ctx.count(`skipped: reminder ${done} less than a day ago`);
      continue;
    }

    let payUrl: string | null = null;
    if (method === 'crypto') payUrl = `${SITE.url}/checkout/payment-confirmation?order=${encodeURIComponent(order.reference)}`;
    if (method === 'cashapp') {
      if (cashApp === undefined) cashApp = await cashAppDetails();
      payUrl = cashApp
        ? `${SITE.url}/checkout/payment-confirmation?order=${encodeURIComponent(order.reference)}&t=${encodeURIComponent(proofToken(order.reference))}`
        : null;
    }

    const name = (order.contact.name ?? order.shipName ?? '').trim().split(/\s+/)[0] ?? '';
    const email = unpaidReminderEmail({
      step,
      firstName: name.length > 1 && name.length < 20 && !name.includes('@') ? name : '',
      reference: order.reference,
      placedAt: order.createdAt,
      items: order.items.map((i) => ({ name: i.name, quantity: i.quantity, lineTotal: Number(i.lineTotal) })),
      subtotal: Number(order.subtotal),
      discountLabel: Number(order.discountTotal) > 0 ? discountLabel(order.discountCode) : null,
      discountTotal: Number(order.discountTotal),
      shipping: Number(order.shipping),
      total: Number(order.total),
      method,
      payUrl,
      cashApp: method === 'cashapp' ? cashApp ?? null : null,
    });

    if (!ctx.dryRun) {
      /* Read the order again: a payment, a cancellation or a screenshot may have landed while this
         run was working through the list. */
      const still = await prisma.order.findFirst({
        where: { id: order.id, status: 'NEW', paymentProofs: { none: {} } },
        select: { events: { where: { summary: { in: [CRYPTO_DETECTED_EVENT, UNPAID_CANCEL_EVENT] } }, select: { id: true } } },
      });
      if (!still || still.events.length > 0) {
        ctx.count('skipped: paid or changed during the run');
        continue;
      }
    }

    const outcome = await ctx.send({
      key: `unpaid:${order.id}:${step}`,
      job: 'unpaid-orders',
      kind: 'TRANSACTIONAL',
      to: order.contact.email,
      subject: email.subject,
      html: email.html,
      contactId: order.contactId,
      orderId: order.id,
    });
    if (outcome.status === 'sent') {
      ctx.count(`reminder ${step} sent`);
      await prisma.orderEvent
        .create({ data: { orderId: order.id, summary: `Payment reminder ${step} emailed.`, detail: `To ${order.contact.email}.` } })
        .catch(() => {});
    } else if (outcome.status === 'dry-run') {
      ctx.count(`would send reminder ${step}`);
    }
  }
}
