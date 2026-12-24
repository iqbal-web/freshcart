/**
 * Push texts for order status changes (FC-28), in the shopper's language (`profiles.locale`).
 * They live here, not in the app's catalogues, because the server sends them.
 */
export type PushStatus = 'paid' | 'picking' | 'out_for_delivery' | 'delivered' | 'cancelled';
export type PushLocale = 'en' | 'bn';

type Text = { title: string; body: (number: string) => string };

const TEXTS: Record<PushLocale, Record<PushStatus, Text>> = {
  en: {
    paid: { title: 'Payment confirmed', body: (n) => `We have your payment for order ${n}.` },
    picking: {
      title: 'Picking your items',
      body: (n) => `A shopper is filling your bags for ${n}.`,
    },
    out_for_delivery: {
      title: 'Out for delivery',
      body: (n) => `Your order ${n} is on its way.`,
    },
    delivered: { title: 'Delivered', body: (n) => `Order ${n} has arrived. Enjoy your groceries!` },
    cancelled: { title: 'Order cancelled', body: (n) => `Order ${n} was cancelled.` },
  },
  bn: {
    paid: { title: 'পেমেন্ট নিশ্চিত', body: (n) => `অর্ডার ${n}-এর পেমেন্ট আমরা পেয়েছি।` },
    picking: { title: 'পণ্য বাছাই চলছে', body: (n) => `${n}-এর জন্য একজন শপার আপনার ব্যাগ ভরছেন।` },
    out_for_delivery: { title: 'ডেলিভারির পথে', body: (n) => `আপনার অর্ডার ${n} পথে আছে।` },
    delivered: { title: 'পৌঁছে গেছে', body: (n) => `অর্ডার ${n} পৌঁছে গেছে। বাজার উপভোগ করুন!` },
    cancelled: { title: 'অর্ডার বাতিল', body: (n) => `অর্ডার ${n} বাতিল হয়েছে।` },
  },
};

const isPushStatus = (status: string): status is PushStatus => status in TEXTS.en;

/** The title and body for `status`, or null for a status that sends no push (pending_payment). */
export function pushText(
  status: string,
  locale: string,
  orderNumber: string,
): { title: string; body: string } | null {
  if (!isPushStatus(status)) return null;
  const text = TEXTS[locale === 'bn' ? 'bn' : 'en'][status];
  return { title: text.title, body: text.body(orderNumber) };
}
