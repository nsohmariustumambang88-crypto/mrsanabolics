/*
  One popup per visit.

  The storefront has three overlays that open on their own: the promotion, the restock sign-up
  and the exit capture. Two of them stacked, or one opening as the other closes, is a nag, and a
  nag teaches people to close everything without reading it. So the first one to open claims the
  visit (sessionStorage, so a new visit starts fresh) and the others stand down.

  The promotion is the exception: by the owner's rule of 31 December 2026 it comes back every
  2 minutes after a close (up to 3 closes), so it TAKES the visit (`takePopupSlot`) while it is
  still due, and the restock and exit popups stay away for that visit.

  Every access is wrapped: private windows throw on storage, and a popup that cannot remember is
  better than a component that throws during render.
*/

const SLOT_KEY = 'mranabolics-popup-slot';

export type PopupName = 'promo' | 'restock' | 'exit';

/** Who has this visit, if anyone. */
export function popupSlotOwner(): PopupName | null {
  try {
    return (window.sessionStorage.getItem(SLOT_KEY) as PopupName | null) ?? null;
  } catch {
    return null;
  }
}

/** True when `name` may open: nobody holds the visit, or `name` already does. */
export function popupSlotFree(name: PopupName): boolean {
  const owner = popupSlotOwner();
  return owner === null || owner === name;
}

/** sessionStorage: when the live chat's message card last left the screen (ms). */
export const CHAT_CARD_GONE_KEY = 'mranabolics-chat-card-gone';
const CHAT_CARD_GAP_MS = 20_000;

/**
 * The live chat (components/chat/chatwoot-widget.tsx) is in the way: its message card is on
 * screen or left it under 20 seconds ago, or the chat window is open. The popups wait rather than
 * land on top of someone reading the card or typing to us, or straight after they closed it.
 *
 * `ignoreCard`: the promotion popup passes it, because it comes back every 2 minutes and the
 * card stays up until somebody closes it, so a visitor who ignores the card would never see the
 * promotion again. The popup (z-50, dimmed backdrop) covers the card (z-40) cleanly.
 */
export function chatInTheWay(ignoreCard = false): boolean {
  const selector = ignoreCard
    ? '.woot-widget-holder:not(.woot--hide)'
    : '[data-chat-teaser], .woot-widget-holder:not(.woot--hide)';
  if (document.querySelector(selector)) return true;
  try {
    const gone = Number(window.sessionStorage.getItem(CHAT_CARD_GONE_KEY));
    return Boolean(gone) && Date.now() - gone < CHAT_CARD_GAP_MS;
  } catch {
    return false;
  }
}

/**
 * Take the visit for `name` even if another popup had it. Only the promotion popup does this,
 * and only while its code is counting down (the owner's rule of 31 December 2026: it comes back
 * every 2 minutes until closed 3 times). It still never opens on top of another dialog; taking
 * the slot makes the restock and exit popups stand down for the rest of the visit.
 */
export function takePopupSlot(name: PopupName): void {
  try {
    window.sessionStorage.setItem(SLOT_KEY, name);
  } catch {
    /* Cannot remember; the in-page checks still keep two from opening at once. */
  }
}

/** Take the visit for `name`. Returns false when another popup already has it. */
export function claimPopupSlot(name: PopupName): boolean {
  if (!popupSlotFree(name)) return false;
  try {
    window.sessionStorage.setItem(SLOT_KEY, name);
  } catch {
    /* Cannot remember; the in-page checks still keep two from opening at once. */
  }
  return true;
}
