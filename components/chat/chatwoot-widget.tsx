'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { MessageSquare } from 'lucide-react';
import { TelegramWidget } from '@/components/chat/telegram-widget';

/*
  Live chat through Chatwoot (16 December 2026, the owner's request: "it should be a live chat,
  replace the telegram chat bubble"). People answer it, from Chatwoot's inbox or its phone app;
  there is no bot.

  Nothing here calls our server. The script, the chat window and every message go between the
  visitor's browser and Chatwoot, so it costs nothing against Vercel's allowance.

  The script loads only when it is needed:
  - when the visitor presses the button, which then opens the chat;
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
*/
const CHATWOOT_BASE_URL = 'https://app.chatwoot.com';
const CHATWOOT_WEBSITE_TOKEN = 'cfCeGHzCFUCr5wsuuTz5AzQe';

const LANGUAGES = ['es', 'fr', 'de', 'it'] as const;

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

function localeFor(pathname: string | null): string {
  const first = (pathname || '/').split('/')[1] as (typeof LANGUAGES)[number];
  return LANGUAGES.includes(first) ? first : 'en';
}

function hasChatted(): boolean {
  return typeof document !== 'undefined' && /(?:^|;\s*)cw_conversation=/.test(document.cookie);
}

export function ChatwootWidget() {
  if (!CHATWOOT_WEBSITE_TOKEN) return <TelegramWidget />;
  return <ChatwootButton token={CHATWOOT_WEBSITE_TOKEN} />;
}

function ChatwootButton({ token }: { token: string }) {
  const pathname = usePathname();
  const locale = localeFor(pathname);
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'failed'>('idle');
  const [unread, setUnread] = useState(false);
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

  const press = () => {
    setUnread(false);
    if (window.$chatwoot && state === 'ready') {
      window.$chatwoot.toggle();
      return;
    }
    openWhenReady.current = true;
    if (state !== 'loading') load();
  };

  /* Chatwoot unreachable (blocked by an extension, or down): send the visitor to Telegram. */
  if (state === 'failed') return <TelegramWidget />;

  return (
    <button
      type="button"
      onClick={press}
      aria-label="Chat with us"
      title="Chat with us"
      aria-busy={state === 'loading'}
      /* Same size and place as the Telegram button it replaced: 44px and 12px from the edge on
         phones, 56px from md, and up while a product page's buy bar shows. */
      data-float-widget
      className="fixed bottom-3 right-3 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-field-indigo shadow-lg transition-[filter] hover:brightness-125 md:bottom-6 md:right-6 md:h-14 md:w-14 [html[data-buybar]_&]:bottom-20"
    >
      <MessageSquare
        className={`h-5 w-5 text-field-foreground md:h-6 md:w-6 ${state === 'loading' ? 'opacity-60' : ''}`}
        strokeWidth={1.5}
      />
      {unread && (
        <span className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-white bg-pigment-madder">
          <span className="sr-only">New message</span>
        </span>
      )}
    </button>
  );
}
