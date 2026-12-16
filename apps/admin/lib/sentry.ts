/**
 * Shared Sentry options for the admin's three runtimes (browser, Node server, Edge), FC-11.
 * Off unless NEXT_PUBLIC_SENTRY_DSN is set, so local development sends nothing
 * (docs/09-ci-cd-and-environments.md). The DSN is public by design; it only allows sending.
 */
type SentryEnv = {
  dsn: string | undefined;
  /** Vercel environment: development, preview or production. */
  appEnv: string | undefined;
  isDev: boolean;
};

export type AdminSentryOptions = {
  dsn: string;
  enabled: boolean;
  environment: string;
  sendDefaultPii: false;
  tracesSampleRate: number;
};

/** Pure, so the privacy and sampling choices are unit-tested. Null means "do not start". */
export function sentryOptions({ dsn, appEnv, isDev }: SentryEnv): AdminSentryOptions | null {
  if (!dsn) return null;
  return {
    dsn,
    enabled: true,
    environment: appEnv ?? (isDev ? 'development' : 'production'),
    // No IP addresses, cookies or request bodies. The admin handles shopper addresses and
    // orders, which must never be copied into error reports.
    sendDefaultPii: false,
    tracesSampleRate: isDev ? 1 : 0.2,
  };
}

/** Reads the environment the same way in every runtime. */
export const adminSentryOptions = (): AdminSentryOptions | null =>
  sentryOptions({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    appEnv: process.env.NEXT_PUBLIC_VERCEL_ENV,
    isDev: process.env.NODE_ENV !== 'production',
  });
