import { TEXT_NUMBER, textUrl } from '@/lib/site';

/** Written in for the visitor, as the WhatsApp button does. */
const MESSAGE = 'Hi, I have a question about your products.';

/*
  The bottom-right button: text us, in the style of Apple's Messages icon (a white speech bubble
  on green), at the owner's request on 12 December 2026. It replaced the Telegram button.

  An sms: link opens the phone's own messaging app on that number: iMessage on an iPhone, SMS on
  Android, Messages on a Mac. A Windows or Linux computer may have nothing that answers it, so
  the number is in the tooltip and the accessible name, where a desktop visitor can read it.

  Same size, corner offsets and buy-bar lift as the WhatsApp button (data-float-widget).
  No client JavaScript: it is a plain link.
*/
export function MessagesWidget() {
  const label = `Text us at ${TEXT_NUMBER}`;
  return (
    <a
      href={textUrl(MESSAGE)}
      aria-label={label}
      title={label}
      data-float-widget
      className="fixed bottom-3 right-3 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-[linear-gradient(180deg,#5FE46F_0%,#18B934_100%)] shadow-lg transition-[filter] hover:brightness-95 md:bottom-6 md:right-6 md:h-14 md:w-14 [html[data-buybar]_&]:bottom-20"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6 md:h-7 md:w-7" fill="#ffffff">
        <path d="M12 3.5c-4.97 0-9 3.36-9 7.5 0 2.4 1.35 4.53 3.45 5.9-.17 1.1-.75 2.2-1.7 3.05-.2.18-.06.5.2.48 1.75-.13 3.3-.78 4.45-1.68.83.17 1.7.25 2.6.25 4.97 0 9-3.58 9-8S16.97 3.5 12 3.5z" />
      </svg>
    </a>
  );
}
