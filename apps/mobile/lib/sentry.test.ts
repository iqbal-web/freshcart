import * as Sentry from '@sentry/react-native';

import { initSentry, sentryOptions } from './sentry';

jest.mock('@sentry/react-native', () => ({
  init: jest.fn(),
  wrap: <T>(c: T) => c,
  wrapExpoRouterErrorBoundary: <T>(c: T) => c,
  reactNavigationIntegration: jest.fn(() => ({ name: 'ReactNavigation' })),
}));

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

  it('samples every trace in development and a fifth in builds', () => {
    expect(sentryOptions({ dsn: DSN, appEnv: undefined, isDev: true })?.tracesSampleRate).toBe(1);
    expect(sentryOptions({ dsn: DSN, appEnv: undefined, isDev: false })?.tracesSampleRate).toBe(
      0.2,
    );
  });

  it('names the environment after the EAS profile, with a fallback', () => {
    expect(sentryOptions({ dsn: DSN, appEnv: 'preview', isDev: false })?.environment).toBe(
      'preview',
    );
    expect(sentryOptions({ dsn: DSN, appEnv: undefined, isDev: false })?.environment).toBe(
      'production',
    );
  });

  it('traces screen navigation', () => {
    const options = sentryOptions({ dsn: DSN, appEnv: undefined, isDev: true });
    expect(options?.integrations).toEqual([{ name: 'ReactNavigation' }]);
  });
});

describe('initSentry', () => {
  const original = process.env.EXPO_PUBLIC_SENTRY_DSN;
  afterEach(() => {
    process.env.EXPO_PUBLIC_SENTRY_DSN = original;
    jest.mocked(Sentry.init).mockClear();
  });

  it('does not start Sentry without a DSN', () => {
    delete process.env.EXPO_PUBLIC_SENTRY_DSN;
    expect(initSentry()).toBe(false);
    expect(Sentry.init).not.toHaveBeenCalled();
  });

  it('starts Sentry when a DSN is set', () => {
    process.env.EXPO_PUBLIC_SENTRY_DSN = DSN;
    expect(initSentry()).toBe(true);
    expect(Sentry.init).toHaveBeenCalledWith(expect.objectContaining({ dsn: DSN }));
  });
});
