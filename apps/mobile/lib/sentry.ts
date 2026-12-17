/**
 * Sentry crash and performance reporting (FC-11, docs/02-architecture.md).
 * Off unless EXPO_PUBLIC_SENTRY_DSN is set, so local development sends nothing
 * (docs/09-ci-cd-and-environments.md: DSN is set for preview and production only).
 */
import * as Sentry from '@sentry/react-native';
import { ErrorBoundary as ExpoRouterErrorBoundary } from 'expo-router';

type SentryEnv = {
  dsn: string | undefined;
  /** EAS profile name: development, e2e, preview or production. */
  appEnv: string | undefined;
  isDev: boolean;
};

/**
 * Screen-change tracing and time-to-initial-display. Registered with Expo Router's navigation
 * container in app/_layout.tsx. Sentry's `expoRouterIntegration` is not used: it reads an
 * expo-router internal file that SDK 58 no longer has, and then silently does nothing (ADR-020).
 */
export const navigationIntegration = Sentry.reactNavigationIntegration({
  enableTimeToInitialDisplay: true,
});

/** Pure, so the privacy and sampling choices are unit-tested. Null means "do not start". */
export function sentryOptions({ dsn, appEnv, isDev }: SentryEnv): Sentry.ReactNativeOptions | null {
  if (!dsn) return null;
  return {
    dsn,
    environment: appEnv ?? (isDev ? 'development' : 'production'),
    // No IP addresses, cookies or request bodies. User context is only an opaque id, set on
    // sign-in (FC-13); never email or name.
    sendDefaultPii: false,
    // Every transaction in development, a fifth in builds (enough for the app-start and
    // time-to-first-product budgets in docs/10-quality-checklists.md).
    tracesSampleRate: isDev ? 1 : 0.2,
    integrations: [navigationIntegration],
    enableNativeFramesTracking: true,
  };
}

/** Starts Sentry once, before the first render. Returns whether it is on. */
export function initSentry(): boolean {
  const options = sentryOptions({
    dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
    appEnv: process.env.EXPO_PUBLIC_APP_ENV,
    isDev: __DEV__,
  });
  if (!options) return false;
  Sentry.init(options);
  return true;
}

/**
 * Expo Router's route error screen, reporting the error first. React swallows errors a
 * boundary handles, so without this Sentry would miss render crashes.
 */
export const ErrorBoundary = Sentry.wrapExpoRouterErrorBoundary(ExpoRouterErrorBoundary);

export const wrapRoot = Sentry.wrap;
