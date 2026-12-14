/*
  "Cash App" at checkout, since December 2026: the customer buys Bitcoin in Cash App and sends it
  to the order's NOWPayments address, so it is an ordinary Bitcoin order underneath. It confirms
  itself through the webhook like any crypto payment, with no screenshot to check. (The older
  Cash App method, paid to our $Cashtag with a screenshot, is the `cashapp` row and stays as it
  was; this one is the `cashapp_bitcoin` row.)

  Plain module, no `server-only`: the checkout panel and the payment page both read it.

  The steps follow Cash App's own help pages as read on 14 December 2026: Bitcoin is bought on the
  Money tab; a withdrawal is entered in BTC or USD (the "USD" label toggles), sent by pasting an
  address or scanning a QR code, at Standard (free, up to 24 hours, at least 0.001 BTC), Rush or
  Priority (about 10 minutes, a network share plus up to $3). Cash App asks for identity
  verification before Bitcoin can be bought or sent.
*/

/** The payment_methods key that lists this option at checkout. */
export const CASHAPP_BITCOIN_KEY = 'cashapp_bitcoin';

/** Order event written when the customer chose it, so the payment page shows the Cash App steps. */
export const CASHAPP_BITCOIN_EVENT = 'Paying with Cash App (Bitcoin).';

/**
 * How much more Bitcoin to buy than the order total, in dollars: Cash App's purchase fee, the
 * Priority fee and a price move while they switch screens. Anything left stays in their Cash App.
 */
export const CASHAPP_BUY_EXTRA = 15;

/** The dollar amount of Bitcoin to buy for an order total, rounded up to a whole dollar. */
export function cashAppBuyAmount(total: number): number {
  return Math.ceil(total + CASHAPP_BUY_EXTRA);
}
