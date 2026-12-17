import { adminSentryOptions, sentryOptions } from './sentry';

const DSN = 'https://public@o0.ingest.sentry.io/0';

describe('sentryOptions', () => {
  it('stays off without a DSN, so local development sends nothing', () => {
    expect(sentryOptions({ dsn: undefined, appEnv: undefined, isDev: true })).toBeNull();
    expect(sentryOptions({ dsn: '', appEnv: 'preview', isDev: false })).toBeNull();
  });

  it('never sends personal data', () => {
    expect(sentryOptions({ dsn: DSN, appEnv: 'production', isDev: false })?.sendDefaultPii).toBe(
      false,
    );
  });

  it('samples every trace in development and a fifth in production', () => {
    expect(sentryOptions({ dsn: DSN, appEnv: undefined, isDev: true })?.tracesSampleRate).toBe(1);
    expect(sentryOptions({ dsn: DSN, appEnv: undefined, isDev: false })?.tracesSampleRate).toBe(
      0.2,
    );
  });

  it('names the environment after the Vercel environment, with a fallback', () => {
    expect(sentryOptions({ dsn: DSN, appEnv: 'preview', isDev: false })?.environment).toBe(
      'preview',
    );
    expect(sentryOptions({ dsn: DSN, appEnv: undefined, isDev: true })?.environment).toBe(
      'development',
    );
  });
});

describe('adminSentryOptions', () => {
  const original = process.env.NEXT_PUBLIC_SENTRY_DSN;
  afterEach(() => {
    process.env.NEXT_PUBLIC_SENTRY_DSN = original;
  });

  it('reads the DSN from the environment', () => {
    delete process.env.NEXT_PUBLIC_SENTRY_DSN;
    expect(adminSentryOptions()).toBeNull();
    process.env.NEXT_PUBLIC_SENTRY_DSN = DSN;
    expect(adminSentryOptions()?.dsn).toBe(DSN);
  });
});
