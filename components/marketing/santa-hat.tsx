import { cn } from '@/lib/utils';

/*
  A Christmas hat, worn tipped to one side on the promotion's big figure ("20%"), at the owner's
  request (1 January 2027). Drawn here rather than an emoji or a picture: the body is the
  palette's madder, so it lifts with the theme like the figure it sits on, and the fur is white in
  both themes, with a faint lamp-black edge so it still reads on the light paper.

  It is decoration only (aria-hidden) and never moves. `festiveEnd` in promo-pieces.tsx decides
  when it is worn.
*/
export function SantaHat({ className }: { className?: string }) {
  const fur = 'fill-white stroke-[hsl(var(--pig-lampblack)/0.16)]';
  return (
    <svg viewBox="0 0 124 110" aria-hidden="true" focusable="false" className={cn('overflow-visible', className)}>
      {/* The body: a tall cone whose tip folds over and hangs down outside its right side. */}
      <path
        className="fill-pigment-madder"
        d="M10 88C16 60 34 28 60 12C78 2 100 8 110 30C115 42 117 56 117 70L106 70C104 56 100 46 92 40C90 56 92 72 96 86Z"
      />
      {/* Shade down the far side and a crease under the fold, so the cloth has a turn to it. */}
      <path className="fill-[hsl(var(--pig-lampblack)/0.2)]" d="M92 40C90 56 92 72 96 86L84 87C82 70 84 54 92 40Z" />
      <path
        className="fill-none stroke-[hsl(var(--pig-lampblack)/0.28)]"
        strokeWidth="3"
        strokeLinecap="round"
        d="M105 66C103 55 99 46 92 40C85 31 77 26 67 23"
      />
      {/* A soft highlight on the near side. */}
      <path
        className="fill-none stroke-[hsl(0_0%_100%/0.22)]"
        strokeWidth="3.5"
        strokeLinecap="round"
        d="M22 76C27 54 38 34 55 21"
      />
      {/* The fur brim. */}
      <path
        className={fur}
        strokeWidth="1.5"
        d="M4 86C34 78 66 75 100 78C106 78.5 109 83 108 88L107 92C106 97 102 99.5 97 99C64 96 34 98 9 104C4 105.5 0 102 0 97L0 93C0 89.5 1.5 87 4 86Z"
      />
      <path
        className="fill-none stroke-[hsl(var(--pig-lampblack)/0.08)]"
        strokeWidth="2"
        strokeLinecap="round"
        d="M10 96C38 89 66 87 98 89"
      />
      {/* The pom-pom on the tip. */}
      <circle className={fur} strokeWidth="1.5" cx="112" cy="74" r="11" />
      <path
        className="fill-none stroke-[hsl(var(--pig-lampblack)/0.1)]"
        strokeWidth="2"
        strokeLinecap="round"
        d="M105 79C108 82.5 113 83.5 117.5 81"
      />
    </svg>
  );
}
