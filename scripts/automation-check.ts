/*
  Checks of the automation against the real database. Run from the repo root:

    node --env-file=.env --conditions=react-server --import tsx scripts/automation-check.ts dry [job]
    node --env-file=.env --conditions=react-server --import tsx scripts/automation-check.ts switches
    node --env-file=.env --conditions=react-server --import tsx scripts/automation-check.ts cron
    node --env-file=.env --conditions=react-server --import tsx scripts/automation-check.ts twice
    node --env-file=.env --conditions=react-server --import tsx scripts/automation-check.ts baskets
    node --env-file=.env --conditions=react-server --import tsx scripts/automation-check.ts tests <job>
    node --env-file=.env --conditions=react-server --import tsx scripts/automation-check.ts status <resendId>…

  `--conditions=react-server` makes `import 'server-only'` resolve to its empty build, so the real
  modules run here unchanged: this checks the code that ships, not a copy of it.

  dry      Every job (or one), dry run: who would get what, as COUNTS only. Sends nothing, takes
           no lock. Each dry run is one row in the run log, marked "test, dry run".
  switches Why each job would not send right now, from the live settings (switch, pause, approved
           template, postal address). Reads only.
  cron     The daily timer's route fails closed: no CRON_SECRET answers 503, a wrong one 401. The
           secret is set only inside this process, never on Vercel. Touches no data.
  daily    The daily timer's whole run as a DRY run: which jobs it would start, in order, and their
           counts. Sends nothing, takes no lock; each job it starts is one "cron, dry run" row.
  twice    The unpaid-order proof, with Resend STUBBED in this process so no email can leave.
           Makes a throwaway contact at an .invalid address and one unpaid order, and runs the
           unpaid-orders job for that order only on simulated days: the same day (reminder 1), the
           same day again (the lock stops it), the same day with the lock removed (the email log
           stops it), then days 1, 2, 4, 5 and 6. Expects reminders 1, 2 and 3 on days 0, 2 and 5,
           each once. Deletes everything it made.
  baskets  The same for basket reminders, on a throwaway subscribed contact's basket, plus the
           restore link working after all three and nothing more for a basket reminded under the
           old one-email schedule. Resend stubbed; deletes everything it made.
  tests    Sends the job's template tests to `automation_copy_to` (the owner) and prints Resend ids.
  status   Resend's last event for each id.
*/
import { NextRequest } from 'next/server';
import { prisma } from '../lib/prisma';
import { getSettings, invalidateSettings } from '../lib/settings';
import { JOBS, excludedFromMarketing, type JobId } from '../lib/automation/jobs';
import { hashRestoreToken, newRestoreToken, restoreBasket, restoreTokenFor } from '../lib/basket';
import { randomBytes } from 'node:crypto';
import { blockedReason } from '../lib/automation/run';
import { handleDailyCron, runDailyJobs, runJobNow } from '../lib/automation/registry';
import { sendTemplateTests } from '../lib/automation/template-tests';
import { resendStatus } from '../lib/automation/sender';

const [mode, ...args] = process.argv.slice(2);

async function dry(only?: string) {
  for (const job of JOBS.filter((j) => !only || j.id === only)) {
    const report = await runJobNow(job.id, { trigger: 'test', dryRun: true, timeBudgetMs: Number(process.env.BUDGET_MS ?? 70_000) });
    console.log(`\n${job.label} [${report.status}]`);
    for (const [k, v] of Object.entries(report.counts)) console.log(`  ${k}: ${v}`);
    if (report.note) console.log(`  note: ${report.note}`);
    if (!Object.keys(report.counts).length) console.log('  nothing to do');
  }
}

async function switches() {
  invalidateSettings();
  const settings = await getSettings();
  for (const job of JOBS) console.log(`${job.label}: ${blockedReason(job, settings) ?? 'WOULD SEND (switched on, nothing blocking)'}`);
}

async function cron() {
  const saved = process.env.CRON_SECRET;
  const call = (auth?: string) =>
    handleDailyCron(new NextRequest('https://www.mrsanabolics.com/api/cron/daily', auth ? { headers: { authorization: auth } } : undefined));
  try {
    delete process.env.CRON_SECRET;
    const none = await call('Bearer anything');
    process.env.CRON_SECRET = 'local-check-only-' + Math.random().toString(36).slice(2);
    const missing = await call();
    const wrong = await call('Bearer not-the-secret');
    console.log(`no CRON_SECRET: ${none.status} (want 503)`);
    console.log(`secret set, no header: ${missing.status} (want 401)`);
    console.log(`secret set, wrong header: ${wrong.status} (want 401)`);
    const pass = none.status === 503 && missing.status === 401 && wrong.status === 401;
    console.log(pass ? 'PASS: the daily timer route fails closed' : 'FAIL');
    if (!pass) process.exitCode = 1;
  } finally {
    if (saved === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = saved;
  }
}

async function daily() {
  const started = Date.now();
  const steps = await runDailyJobs({ dryRun: true });
  for (const s of steps) {
    console.log(`\n${s.job} [${s.status}]${s.note ? ` ${s.note}` : ''}`);
    for (const [k, v] of Object.entries(s.counts ?? {})) console.log(`  ${k}: ${v}`);
  }
  console.log(`\nwhole run: ${Math.round((Date.now() - started) / 1000)} s (the function allows 60)`);
}

/** Replace Resend with a stub for this process: every send "succeeds" and nothing leaves. */
function stubResend(): { sends: () => number } {
  let sends = 0;
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (url.startsWith('https://api.resend.com/')) {
      if ((init?.method ?? 'GET').toUpperCase() === 'POST') sends += 1;
      return new Response(JSON.stringify({ id: `stub-${sends}`, last_event: 'stubbed' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    return real(input, init);
  }) as typeof fetch;
  return { sends: () => sends };
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** How far back the simulated days start: before the automation existed, so no real run's lock is
    in the way, and old enough that nothing simulated counts toward a real person's 24 hours. */
const SIMULATE_FROM = 60 * DAY;

/** Run one job as a test on a simulated day, then date the rows it sent to that day, so the next
    simulated day sees them where they would be. Prints the counts. */
async function simulatedRun(job: JobId, label: string, now: Date, only: { orderIds?: string[]; basketIds?: string[] }, runIds: string[]) {
  const report = await runJobNow(job, { trigger: 'test', dryRun: false, ignoreSwitches: true, only, now, timeBudgetMs: 120_000 });
  runIds.push(report.runId ?? '');
  if (report.runId) {
    await prisma.emailLog.updateMany({ where: { runId: report.runId, status: 'SENT' }, data: { createdAt: now, sentAt: now } });
  }
  console.log(`${label}: ${report.status}${report.note ? ` (${report.note})` : ''} ${JSON.stringify(report.counts)}`);
  return report;
}

/*
  The unpaid-order proof (since 5 December 2026: three reminders). One bank-transfer order placed
  60 days ago, walked through simulated days: the same day (reminder 1), the same day again
  (the lock stops it), the same day with the lock removed (the email log stops it), day 1 (nothing
  due), day 2 (reminder 2), day 4 (nothing due), day 5 (reminder 3, "the last"), day 6 (all sent).
*/
async function twice() {
  const stub = stubResend();
  const email = `automation-check-${Date.now().toString(36)}@example.invalid`;
  const existing = await prisma.contact.findUnique({ where: { email } });
  if (existing) throw new Error('A contact with the test address already exists; not touching it.');
  const contact = await prisma.contact.create({ data: { email, name: 'Automation Test', firstSource: 'automation test' } });
  const reference = `MRA-T${Date.now().toString(36).toUpperCase().slice(-5)}`;
  /* Simulated days sit 60 days back: the real timer's runs hold today's and recent days' locks. */
  const placed = new Date(Date.now() - SIMULATE_FROM);
  const order = await prisma.order.create({
    data: {
      reference,
      contactId: contact.id,
      status: 'NEW',
      shipName: 'Automation Test',
      shipLine1: '1 Test Street',
      shipCity: 'Test',
      shipPostcode: '',
      shipCountry: 'US',
      subtotal: '120.00',
      shipping: '9.00',
      total: '129.00',
      notes: 'Payment: bank_transfer',
      createdAt: placed,
      items: { create: [{ name: 'Test line', slug: 'test-line', unitPrice: '120.00', quantity: 1, lineTotal: '120.00' }] },
    },
  });
  const only = { orderIds: [order.id] };
  const at = (ms: number) => new Date(placed.getTime() + ms);
  const runIds: string[] = [];
  try {
    const day0 = await simulatedRun('unpaid-orders', 'same day, 3 hours after the order', at(3 * HOUR), only, runIds);
    const again = await simulatedRun('unpaid-orders', 'same day again (lock held)', at(3 * HOUR + 60_000), only, runIds);
    const period = (await prisma.automationRun.findUnique({ where: { id: day0.runId! } }))!.period;
    await prisma.automationLock.deleteMany({ where: { key: `unpaid-orders:${period}` } });
    const dup = await simulatedRun('unpaid-orders', 'same day, lock removed (a duplicate delivery)', at(3 * HOUR + 120_000), only, runIds);
    const day1 = await simulatedRun('unpaid-orders', 'day 1', at(DAY + 3 * HOUR), only, runIds);
    const day2 = await simulatedRun('unpaid-orders', 'day 2', at(2 * DAY + 3 * HOUR), only, runIds);
    const day4 = await simulatedRun('unpaid-orders', 'day 4', at(4 * DAY + 3 * HOUR), only, runIds);
    const day5 = await simulatedRun('unpaid-orders', 'day 5', at(5 * DAY + 3 * HOUR), only, runIds);
    const day6 = await simulatedRun('unpaid-orders', 'day 6', at(6 * DAY + 3 * HOUR - 60_000), only, runIds);

    const sent = await prisma.emailLog.findMany({ where: { orderId: order.id, status: 'SENT' }, orderBy: { createdAt: 'asc' }, select: { key: true, subject: true } });
    for (const s of sent) console.log(`  sent ${s.key.replace(order.id, '<order>')}: ${s.subject}`);
    console.log(`calls to (stubbed) Resend: ${stub.sends()}`);
    const pass =
      stub.sends() === 3 &&
      sent.map((s) => s.key.split(':').pop()).join() === '1,2,3' &&
      /^Last reminder/.test(sent[2]?.subject ?? '') &&
      day0.counts['reminder 1 sent'] === 1 &&
      again.status === 'SKIPPED' &&
      !dup.counts['sent'] &&
      !day1.counts['sent'] &&
      day2.counts['reminder 2 sent'] === 1 &&
      !day4.counts['sent'] &&
      day5.counts['reminder 3 sent'] === 1 &&
      day6.counts['skipped: all three reminders sent'] === 1;
    console.log(pass ? 'PASS: three reminders on days 0, 2 and 5, each once; the lock and the email log stopped every repeat' : 'FAIL');
    if (!pass) process.exitCode = 1;
  } finally {
    await prisma.emailLog.deleteMany({ where: { orderId: order.id } });
    await prisma.emailLog.deleteMany({ where: { runId: { in: runIds.filter(Boolean) } } });
    await prisma.automationRun.deleteMany({ where: { id: { in: runIds.filter(Boolean) } } });
    await prisma.automationLock.deleteMany({ where: { runId: { in: runIds.filter(Boolean) } } });
    await prisma.order.delete({ where: { id: order.id } });
    await prisma.contact.delete({ where: { id: contact.id } });
    console.log('cleaned up the test order, contact, runs, locks and log rows');
  }
}

/*
  The basket proof (since 5 December 2026: three reminders). A throwaway subscribed contact at an
  .invalid address, with a basket left at the checkout 60 days ago, walked through simulated
  days like the order above; then the restore link from the emails is opened. A second basket,
  reminded once under the old one-email schedule (a random restore token), must get nothing more.
  Resend is stubbed; only these two baskets are looked at.
*/
async function baskets() {
  const stub = stubResend();
  const stamp = Date.now().toString(36);
  const email = `automation-basket-${stamp}@example.invalid`;
  if (await prisma.contact.findUnique({ where: { email } })) throw new Error('A contact with the test address already exists; not touching it.');
  const candidates = await prisma.product.findMany({
    where: { inStock: true, price: { gte: 40, lte: 120 }, NOT: { images: { isEmpty: true } } },
    select: { id: true, name: true, subcategoryName: true, category: { select: { slug: true } } },
    take: 20,
  });
  const product = candidates.find((p) => !excludedFromMarketing({ name: p.name, categorySlug: p.category?.slug, group: p.subcategoryName }));
  if (!product) throw new Error('No in-stock product to put in the test basket.');

  const contact = await prisma.contact.create({ data: { email, name: 'Automation Test', firstSource: 'automation test' } });
  const subscriber = await prisma.subscriber.create({
    data: { email, source: 'automation test', consentText: 'Automation test, not a person.', unsubscribeToken: randomBytes(24).toString('base64url'), contactId: contact.id, welcomeStep: 3 },
  });
  const left = new Date(Date.now() - SIMULATE_FROM);
  const visitor = await prisma.visitor.create({ data: { token: `automation-${stamp}-a`, contactId: contact.id, source: 'automation test' } });
  const oldVisitor = await prisma.visitor.create({ data: { token: `automation-${stamp}-b`, contactId: contact.id, source: 'automation test' } });
  const items = [{ productId: product.id, quantity: 1 }];
  const basket = await prisma.basket.create({ data: { visitorId: visitor.id, items, itemCount: 1, subtotal: '60.00', checkoutAt: left, createdAt: left } });
  const only = { basketIds: [basket.id] };
  const at = (ms: number) => new Date(left.getTime() + ms);
  const runIds: string[] = [];
  const keys = [`basket:${basket.id}`, `basket:${basket.id}:2`, `basket:${basket.id}:3`];
  try {
    const early = await simulatedRun('basket-reminders', '1 hour after leaving', at(HOUR), only, runIds);
    /* The same simulated day again: free its lock, as the next real day would be free. */
    if (early.runId) await prisma.automationLock.deleteMany({ where: { runId: early.runId } });
    const day0 = await simulatedRun('basket-reminders', 'same day, 3 hours after leaving', at(3 * HOUR), only, runIds);
    const day1 = await simulatedRun('basket-reminders', 'day 1', at(DAY + 3 * HOUR), only, runIds);
    const day2 = await simulatedRun('basket-reminders', 'day 2', at(2 * DAY + 3 * HOUR), only, runIds);
    const day4 = await simulatedRun('basket-reminders', 'day 4', at(4 * DAY + 3 * HOUR), only, runIds);
    const day5 = await simulatedRun('basket-reminders', 'day 5', at(5 * DAY + 3 * HOUR), only, runIds);
    const day6 = await simulatedRun('basket-reminders', 'day 6', at(6 * DAY + 3 * HOUR - 60_000), only, runIds);
    /* A second basket of the same person, reminded once under the old one-email schedule (a
       random restore token). Made only now, so it does not hold the first basket back. */
    const oldBasket = await prisma.basket.create({
      data: { visitorId: oldVisitor.id, items, itemCount: 1, subtotal: '60.00', checkoutAt: at(5 * DAY), createdAt: at(5 * DAY), remindedAt: at(5 * DAY + 3 * HOUR), restoreTokenHash: hashRestoreToken(newRestoreToken()) },
    });
    keys.push(`basket:${oldBasket.id}`);
    await prisma.emailLog.create({
      data: { key: `basket:${oldBasket.id}`, job: 'basket-reminders', kind: 'MARKETING', toEmail: email, subject: 'Old one-email reminder (test)', status: 'SENT', createdAt: at(5 * DAY + 3 * HOUR), sentAt: at(5 * DAY + 3 * HOUR) },
    });
    const old = await simulatedRun('basket-reminders', 'old-schedule basket, two days later', at(7 * DAY + 3 * HOUR), { basketIds: [oldBasket.id] }, runIds);

    const sent = await prisma.emailLog.findMany({ where: { key: { in: keys.slice(0, 3) }, status: 'SENT' }, orderBy: { createdAt: 'asc' }, select: { key: true, subject: true } });
    for (const s of sent) console.log(`  sent ${s.key.replace(basket.id, '<basket>')}: ${s.subject}`);
    const restored = await restoreBasket(restoreTokenFor(basket.id));
    console.log(`restore link from the emails: ${restored ? `${restored.length} line(s) back` : 'DEAD'}; calls to (stubbed) Resend: ${stub.sends()}`);
    const pass =
      stub.sends() === 3 &&
      sent.length === 3 &&
      /^Last reminder/.test(sent[2]?.subject ?? '') &&
      !early.counts['sent'] &&
      day0.counts['reminder 1 sent'] === 1 &&
      !day1.counts['sent'] &&
      day2.counts['reminder 2 sent'] === 1 &&
      !day4.counts['sent'] &&
      day5.counts['reminder 3 sent'] === 1 &&
      day6.counts['skipped: all three reminders sent'] === 1 &&
      old.counts['skipped: reminded once under the old one-email schedule'] === 1 &&
      restored?.length === 1;
    console.log(pass ? 'PASS: three basket reminders on days 0, 2 and 5, one restore link for all three, nothing more for an old-schedule basket' : 'FAIL');
    if (!pass) process.exitCode = 1;
  } finally {
    await prisma.emailLog.deleteMany({ where: { key: { in: keys } } });
    await prisma.emailLog.deleteMany({ where: { runId: { in: runIds.filter(Boolean) } } });
    await prisma.automationRun.deleteMany({ where: { id: { in: runIds.filter(Boolean) } } });
    await prisma.automationLock.deleteMany({ where: { runId: { in: runIds.filter(Boolean) } } });
    await prisma.visitor.deleteMany({ where: { id: { in: [visitor.id, oldVisitor.id] } } });
    await prisma.subscriber.delete({ where: { id: subscriber.id } });
    await prisma.contact.delete({ where: { id: contact.id } });
    console.log('cleaned up the test baskets, visitors, subscriber, contact, runs, locks and log rows');
  }
}

async function tests(job: string) {
  const result = await sendTemplateTests(job);
  console.log(JSON.stringify(result, null, 1));
  if (!result.ok) process.exitCode = 1;
}

async function status(ids: string[]) {
  for (const id of ids) console.log(id, await resendStatus(id));
}

(async () => {
  if (mode === 'dry') await dry(args[0]);
  else if (mode === 'switches') await switches();
  else if (mode === 'cron') await cron();
  else if (mode === 'daily') await daily();
  else if (mode === 'twice') await twice();
  else if (mode === 'baskets') await baskets();
  else if (mode === 'tests') await tests(args[0] as JobId);
  else if (mode === 'status') await status(args);
  else console.log('modes: dry [job] | switches | cron | daily | twice | baskets | tests <job> | status <id>…');
  await prisma.$disconnect();
})().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
