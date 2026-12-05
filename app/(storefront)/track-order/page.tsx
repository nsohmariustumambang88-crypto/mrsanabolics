import type { Metadata } from 'next';
import { TrackOrder } from '@/components/orders/track-order';

/*
  Track your order.

  A static page: the form and its help text are the same for everybody, so the page is built once
  a week like the rest of the storefront, and the order itself arrives only when the visitor
  presses the button (POST /api/orders/track). Nothing about one customer's order is ever in the
  cached HTML. `?order=MRA-…` prefills the number; the component reads it from the location after
  load rather than through useSearchParams, which would turn the whole page into client rendering.
*/

export const metadata: Metadata = {
  title: 'Track your order',
  description:
    'Check where your MrsAnabolics order is: payment, packing, shipping and delivery. Enter your order number and the email you ordered with.',
  alternates: { canonical: '/track-order' },
};

export const revalidate = 604800;

export default function TrackOrderPage() {
  return <TrackOrder />;
}
