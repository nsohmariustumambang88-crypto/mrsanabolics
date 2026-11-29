import NextLink from 'next/link';
import type { ComponentPropsWithoutRef } from 'react';

/*
  Every link in the admin goes through this, and it does not prefetch.

  Next prefetches every <Link> that scrolls into view. Every admin page is force-dynamic, so
  each prefetch is a server render: requireAdmin, the dashboard layout's reads and the page's
  own queries. Opening one screen rendered every menu item, and the Analytics list rendered the
  page of every visitor on screen. On 28-29 November 2026 that was about 1,400 renders a day,
  a quarter of the shop's function calls on Vercel's free allowance, for one person using the
  admin. A click now renders the one page asked for. Pass `prefetch` to opt a link back in.

  No 'use client' and no hooks, so server and client components can both use it as they used
  next/link.
*/
export default function AdminLink({ prefetch = false, ...props }: ComponentPropsWithoutRef<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />;
}
