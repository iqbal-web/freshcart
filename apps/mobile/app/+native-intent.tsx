import { handleURLCallback } from '@stripe/stripe-react-native';

import { STRIPE_RETURN_PATH } from '@/lib/stripe';

/**
 * Links the system opens the app with (Expo Router native intent). Stripe's return link after a
 * bank's check (FC-26) goes to Stripe, and the shopper stays where they are, in checkout; every
 * other link is routed as usual.
 */
export async function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  if (!path.includes(STRIPE_RETURN_PATH)) return path;
  try {
    await handleURLCallback(path);
  } catch {
    // Stripe ignores links it did not make; nothing else to do.
  }
  return null;
}
