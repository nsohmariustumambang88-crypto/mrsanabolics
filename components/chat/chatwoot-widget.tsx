'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { MessageSquare, X } from 'lucide-react';
import { TelegramWidget } from '@/components/chat/telegram-widget';
import { BullMark } from '@/components/brand/bull-mark';
import { CHAT_CARD_GONE_KEY, popupSlotOwner } from '@/components/marketing/popup-slot';

/*
  Live chat through Chatwoot (16 December 2026, the owner's request: "it should be a live chat,
  replace the telegram chat bubble"). People answer it, from Chatwoot's inbox or its phone app;
  there is no bot.

  Nothing here calls our server. The script, the chat window and every message go between the
  visitor's browser and Chatwoot, so it costs nothing against Vercel's allowance.

  The script loads only when it is needed:
  - when the visitor presses the button (or the message card's Reply), which then opens the chat;
  - on page load for a browser that has opened the chat before (Chatwoot's `cw_conversation`
    cookie), so a reply sent while they were away reaches them.
  A visitor who never presses it downloads nothing from Chatwoot, and a crawler that renders the
  page never creates a Chatwoot contact.

  The button is ours, not Chatwoot's (`hideMessageBubble`), so it keeps the floating buttons'
  place: above the phone tab bar and the product page's buy bar (`data-float-widget`, the rules at
  the foot of globals.css), with WhatsApp on the other side.

  The website token is public by design: Chatwoot's own snippet prints it in every page. It is
  not a secret and is not the account's API key. With no token set, the Telegram button shows
  instead, so the shop is never left without a way to reach a person.

  The message card (17 December 2026, the owner's request: make the chat noticeable). A small card
  from the shop rises above the button, with a "1" on the button, Reply and a close button. It is
  part of this page, not Chatwoot's, so it costs nothing until Reply is pressed. Rules, as agreed
  with the owner:
  - after 25 seconds of the visit, or halfway down a product page; on the payment page after two
    minutes, and only while the order is unpaid;
  - once a visit; closed with X, it stays away three days; never for a browser that has chatted;
  - never over an open popup, the cart or search (it waits for them, then 10 seconds more), nor
    while a field has focus; in a visit the promotion, sign-up or exit popup already had, not
    before a minute in; and the restock sign-up does not open while the card is on screen;
  - it never opens the chat window by itself, and it speaks as the shop: no invented agent, no
    "typing…".
  The wording is the owner's: one line everywhere, and the payment line on checkout and payment.
*/
const CHATWOOT_BASE_URL = 'https://app.chatwoot.com';
const CHATWOOT_WEBSITE_TOKEN = 'cfCeGHzCFUCr5wsuuTz5AzQe';

const LANGUAGES = ['es', 'fr', 'de', 'it'] as const;
type Lang = 'en' | (typeof LANGUAGES)[number];

const TEASER_AFTER_MS = 25_000;
/** When the promotion, sign-up or exit popup already had this visit, the card waits until here. */
const AFTER_POPUP_MS = 60_000;
/** After a popup, the cart or search closes, the card waits this long before it appears. */
const AFTER_OVERLAY_MS = 10_000;
const TEASER_QUIET_MS = 3 * 24 * 60 * 60 * 1000;
/** sessionStorage: when this visit began, so the 25 seconds carry across pages. */
const VISIT_START_KEY = 'mranabolics-chat-visit-start';
/** sessionStorage: the card has shown this visit. */
const TEASER_SHOWN_KEY = 'mranabolics-chat-teaser-shown';
/** localStorage: when the card was last closed with X (ms). */
const TEASER_CLOSED_KEY = 'mranabolics-chat-teaser-closed';

const TEASER_TEXT: Record<Lang, string> = {
  en: 'Questions about a product, an order, payment or delivery? Message us.',
  es: '¿Preguntas sobre un producto, un pedido, el pago o el envío? Escríbenos.',
  fr: 'Des questions sur un produit, une commande, le paiement ou la livraison ? Écrivez-nous.',
  de: 'Fragen zu einem Produkt, einer Bestellung, zur Zahlung oder zum Versand? Schreiben Sie uns.',
  it: 'Domande su un prodotto, un ordine, il pagamento o la spedizione? Scrivici.',
};
/** Checkout and the payment page, which are English only. */
const PAYING_TEXT = 'Need help paying with Bitcoin, Cash App or other modes? We\u2019ll walk you through it.';
const REPLY: Record<Lang, string> = {
  en: 'Reply',
  es: 'Responder',
  fr: 'Répondre',
  de: 'Antworten',
  it: 'Rispondi',
};
const CLOSE: Record<Lang, string> = {
  en: 'Close message',
  es: 'Cerrar mensaje',
  fr: 'Fermer le message',
  de: 'Nachricht schließen',
  it: 'Chiudi messaggio',
};

type ChatwootApi = {
  toggle: (state?: 'open' | 'close') => void;
  setLocale: (locale: string) => void;
};

declare global {
  interface Window {
    $chatwoot?: ChatwootApi;
    chatwootSDK?: { run: (options: { websiteToken: string; baseUrl: string }) => void };
    chatwootSettings?: Record<string, unknown>;
  }
}

function localeFor(pathname: string | null): Lang {
  const first = (pathname || '/').split('/')[1] as (typeof LANGUAGES)[number];
  return LANGUAGES.includes(first) ? first : 'en';
}

function hasChatted(): boolean {
  return typeof document !== 'undefined' && /(?:^|;\s*)cw_conversation=/.test(document.cookie);
}

/* Private windows throw on storage: a card that cannot remember is better than one that throws. */
type Store = 'localStorage' | 'sessionStorage';
function read(store: Store, key: string): string | null {
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
}
function write(store: Store, key: string, value: string) {
  try {
    window[store].setItem(key, value);
  } catch {
    /* Cannot remember. */
  }
}

function teaserAllowed(): boolean {
  if (hasChatted() || read('sessionStorage', TEASER_SHOWN_KEY)) return false;
  const closedAt = Number(read('localStorage', TEASER_CLOSED_KEY));
  return !(closedAt && Date.now() - closedAt < TEASER_QUIET_MS);
}

/** A popup, the cart, search or the menu is open, or the visitor is typing: wait. */
function somethingInTheWay(): boolean {
  if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return true;
  const el = document.activeElement as HTMLElement | null;
  return Boolean(
    el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable),
  );
}

export function ChatwootWidget({
  teaser = true,
  teaserDelayMs,
}: {
  /** False: the button only, never the message card. */
  teaser?: boolean;
  /** Show the card this long after the page opened, instead of 25 seconds into the visit. */
  teaserDelayMs?: number;
}) {
  if (!CHATWOOT_WEBSITE_TOKEN) return <TelegramWidget />;
  return <ChatwootButton token={CHATWOOT_WEBSITE_TOKEN} teaser={teaser} teaserDelayMs={teaserDelayMs} />;
}

function ChatwootButton({
  token,
  teaser,
  teaserDelayMs,
}: {
  token: string;
  teaser: boolean;
  teaserDelayMs?: number;
}) {
  const pathname = usePathname();
  const locale = localeFor(pathname);
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'failed'>('idle');
  const [unread, setUnread] = useState(false);
  const [teaserOpen, setTeaserOpen] = useState(false);
  const openWhenReady = useRef(false);
  const localeRef = useRef(locale);
  localeRef.current = locale;

  const load = useCallback(() => {
    if (document.getElementById('chatwoot-sdk')) return;
    setState('loading');
    window.chatwootSettings = {
      hideMessageBubble: true,
      position: 'right',
      locale: localeRef.current,
      type: 'standard',
      darkMode: document.documentElement.classList.contains('dark') ? 'auto' : 'light',
    };
    const script = document.createElement('script');
    script.id = 'chatwoot-sdk';
    script.src = `${CHATWOOT_BASE_URL}/packs/js/sdk.js`;
    script.async = true;
    script.onload = () => window.chatwootSDK?.run({ websiteToken: token, baseUrl: CHATWOOT_BASE_URL });
    script.onerror = () => {
      script.remove();
      setState('failed');
    };
    document.body.appendChild(script);
  }, [token]);

  useEffect(() => {
    const onReady = () => {
      setState('ready');
      if (openWhenReady.current) {
        openWhenReady.current = false;
        window.$chatwoot?.toggle('open');
      }
    };
    /* A reply from the shop while the window is closed: a dot on the button until it is pressed. */
    const onMessage = () => setUnread(true);
    window.addEventListener('chatwoot:ready', onReady);
    window.addEventListener('chatwoot:on-message', onMessage);
    if (window.$chatwoot) setState('ready');
    else if (hasChatted()) load();
    return () => {
      window.removeEventListener('chatwoot:ready', onReady);
      window.removeEventListener('chatwoot:on-message', onMessage);
    };
  }, [load]);

  /* The translated pages (/es /fr /de /it) get the chat in their language. */
  useEffect(() => {
    if (state === 'ready') window.$chatwoot?.setLocale(locale);
  }, [state, locale]);

  /* When the message card shows. Its timer restarts its count on each page, from the visit start. */
  useEffect(() => {
    if (!teaser || !teaserAllowed()) return;
    const visitBased = teaserDelayMs === undefined;
    let start = Date.now();
    if (visitBased) {
      start = Number(read('sessionStorage', VISIT_START_KEY)) || start;
      write('sessionStorage', VISIT_START_KEY, String(start));
    }
    const due = start + (visitBased ? TEASER_AFTER_MS : teaserDelayMs);
    let timer: number | undefined;
    let shown = false;
    let blockedAt = 0;
    const later = (ms: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(tryShow, Math.max(0, ms));
    };
    const tryShow = () => {
      if (shown) return;
      if (!teaserAllowed()) {
        shown = true;
        return;
      }
      const now = Date.now();
      if (somethingInTheWay()) {
        blockedAt = now;
        later(3000);
        return;
      }
      /* Not straight after a popup or the cart closes: give the visitor a moment. */
      if (blockedAt && now - blockedAt < AFTER_OVERLAY_MS) {
        later(blockedAt + AFTER_OVERLAY_MS - now);
        return;
      }
      /* The promotion, sign-up or exit popup already had this visit: wait until a minute in. */
      if (visitBased && popupSlotOwner() && now < start + AFTER_POPUP_MS) {
        later(start + AFTER_POPUP_MS - now);
        return;
      }
      shown = true;
      write('sessionStorage', TEASER_SHOWN_KEY, '1');
      setTeaserOpen(true);
    };
    later(due - Date.now());

    /* A product page read halfway down is interest too. */
    const onScroll = () => {
      const page = document.documentElement;
      if (window.scrollY + window.innerHeight < page.scrollHeight * 0.5) return;
      window.removeEventListener('scroll', onScroll);
      tryShow();
    };
    const productPage = visitBased && (pathname ?? '').startsWith('/product/');
    if (productPage) window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [teaser, teaserDelayMs, pathname]);

  /* When the card leaves the screen, the popups give it 20 seconds' room (chatInTheWay). */
  const teaserWasOpen = useRef(false);
  useEffect(() => {
    if (teaserWasOpen.current && !teaserOpen) {
      write('sessionStorage', CHAT_CARD_GONE_KEY, String(Date.now()));
    }
    teaserWasOpen.current = teaserOpen;
  }, [teaserOpen]);

  const press = () => {
    setUnread(false);
    setTeaserOpen(false);
    if (window.$chatwoot && state === 'ready') {
      window.$chatwoot.toggle();
      return;
    }
    openWhenReady.current = true;
    if (state !== 'loading') load();
  };

  const closeTeaser = () => {
    setTeaserOpen(false);
    write('localStorage', TEASER_CLOSED_KEY, String(Date.now()));
  };

  /* Chatwoot unreachable (blocked by an extension, or down): send the visitor to Telegram. */
  if (state === 'failed') return <TelegramWidget />;

  const paying = (pathname ?? '').startsWith('/checkout');
  const message = paying ? PAYING_TEXT : TEASER_TEXT[locale];

  return (
    /* Same size and place as the Telegram button it replaced: 44px and 12px from the edge on
       phones, 56px from md, and up while a product page's buy bar shows. The card sits above it. */
    <div
      data-float-widget
      className="fixed bottom-3 right-3 z-40 md:bottom-6 md:right-6 [html[data-buybar]_&]:bottom-20"
    >
      <div aria-live="polite">
        {teaserOpen && (
          <div
            /* The popups wait while this is on screen (chatInTheWay in popup-slot.ts). */
            data-chat-teaser
            className="absolute bottom-full right-0 mb-3 w-[min(20rem,calc(100vw-1.5rem))] animate-in fade-in-0 slide-in-from-bottom-2 duration-300"
            onKeyDown={(event) => {
              if (event.key === 'Escape') closeTeaser();
            }}
          >
            <div className="relative rounded-lg border border-rule bg-card p-4 shadow-lift-strong">
              <div className="flex items-start gap-3">
                <BullMark className="mt-0.5 w-9 shrink-0" />
                {/* The text opens the chat too; Reply is the keyboard's way in, so this one is not. */}
                <button type="button" tabIndex={-1} onClick={press} className="min-w-0 flex-1 text-left">
                  <span className="block text-sm font-semibold text-ink">MrsAnabolics</span>
                  <span className="mt-1 block text-sm leading-snug text-ink-soft">{message}</span>
                </button>
                <button
                  type="button"
                  onClick={closeTeaser}
                  aria-label={CLOSE[locale]}
                  className="-mr-2 -mt-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-faint transition-colors hover:text-ink"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
              <button
                type="button"
                onClick={press}
                className="mt-3 flex h-10 w-full items-center justify-center rounded-md bg-ink text-sm font-semibold text-paper transition-colors hover:bg-ink-soft"
              >
                {REPLY[locale]}
              </button>
              {/* The tail, pointing at the button's centre (22px in on phones, 28px from md). */}
              <span
                aria-hidden="true"
                className="absolute -bottom-[7px] right-[15px] h-3 w-3 rotate-45 border-b border-r border-rule bg-card md:right-[21px]"
              />
            </div>
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={press}
        aria-label="Chat with us"
        title="Chat with us"
        aria-busy={state === 'loading'}
        className="relative flex h-11 w-11 items-center justify-center rounded-full bg-field-indigo shadow-lg transition-[filter] hover:brightness-125 md:h-14 md:w-14"
      >
        <MessageSquare
          className={`h-5 w-5 text-field-foreground md:h-6 md:w-6 ${state === 'loading' ? 'opacity-60' : ''}`}
          strokeWidth={1.5}
        />
        {(unread || teaserOpen) && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border-2 border-paper bg-pigment-madder px-1 text-[11px] font-bold leading-none text-white">
            1<span className="sr-only"> new message</span>
          </span>
        )}
      </button>
    </div>
  );
}
