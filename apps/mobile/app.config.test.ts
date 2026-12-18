import { colors } from '@freshcart/ui/tokens';

import appConfig, { NATIVE_COLORS } from './app.config';

describe('app config', () => {
  it('mirrors the design tokens for native colours', () => {
    expect(NATIVE_COLORS).toEqual({
      surface: colors.light.surface,
      brand: colors.light.brand,
      brandDeep: colors.light['brand-deep'],
      darkBg: colors.dark.bg,
    });
  });

  it('follows the system colour scheme and uses typed routes', () => {
    const config = appConfig({ config: {} } as Parameters<typeof appConfig>[0]);
    expect(config.userInterfaceStyle).toBe('automatic');
    expect(config.scheme).toBe('freshcart');
    expect(config.experiments?.typedRoutes).toBe(true);
  });

  it("sends pushes to notify's 'orders' channel by default", () => {
    const config = appConfig({ config: {} } as Parameters<typeof appConfig>[0]);
    const plugin = config.plugins?.find(
      (p): p is [string, { defaultChannel: string }] =>
        Array.isArray(p) && p[0] === 'expo-notifications',
    );
    expect(plugin?.[1].defaultChannel).toBe('orders');
  });

  describe('plain HTTP', () => {
    const original = process.env.EXPO_PUBLIC_APP_ENV;
    afterEach(() => {
      if (original === undefined) delete process.env.EXPO_PUBLIC_APP_ENV;
      else process.env.EXPO_PUBLIC_APP_ENV = original;
    });
    const cleartext = () =>
      appConfig({ config: {} } as Parameters<typeof appConfig>[0]).plugins?.some(
        (p) => Array.isArray(p) && p[0] === 'expo-build-properties',
      );

    it('is allowed in E2E builds, for local Supabase on the emulator host', () => {
      process.env.EXPO_PUBLIC_APP_ENV = 'e2e';
      expect(cleartext()).toBe(true);
    });

    it.each(['development', 'preview', 'production'])('stays blocked in %s builds', (env) => {
      process.env.EXPO_PUBLIC_APP_ENV = env;
      expect(cleartext()).toBe(false);
    });
  });
});
