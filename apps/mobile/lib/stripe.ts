/**
 * Stripe in the app (FC-26, ADR-038). Only the publishable key lives here: it is public by
 * design, and everything that needs the secret key happens in the Edge Functions (CLAUDE.md
 * rule 7). Without a key, card payments stay switched off and cash still works.
 */
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';

/** EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY (`pk_test_…`), or empty when card payments are not set up. */
export const stripePublishableKey = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '';

/** Whether the app can take card payments: a publishable key is set. */
export const cardPaymentsEnabled = (key: string = stripePublishableKey): boolean =>
  /^pk_(test|live)_\w+$/.test(key);

/** The path of the link Stripe opens to come back to the app after a bank's check (3-D Secure). */
export const STRIPE_RETURN_PATH = 'stripe-redirect';

/** The app's own link scheme, as StripeProvider wants it; Expo Go's differs from a build's. */
export const stripeUrlScheme = (): string =>
  Constants.appOwnership === 'expo' ? Linking.createURL('/--/') : Linking.createURL('');

/** Where Stripe returns after a bank's check. */
export const stripeReturnUrl = (): string => Linking.createURL(STRIPE_RETURN_PATH);
