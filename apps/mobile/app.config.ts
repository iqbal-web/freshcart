import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Native colours for splash screen, icon and root background. Expo's config loader cannot
 * import TypeScript from workspace packages, so these mirror `@freshcart/ui/tokens`;
 * app.config.test.ts fails if they drift.
 */
export const NATIVE_COLORS = {
  surface: '#FFFFFF',
  brandDeep: '#0B5A2D',
  darkBg: '#0B120D',
} as const;

/** Expo app config. Dark mode follows the system setting (docs/05-design-guidelines.md §1). */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'FreshCart',
  slug: 'freshcart',
  scheme: 'freshcart',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  backgroundColor: NATIVE_COLORS.surface,
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'dev.freshcart.app',
  },
  android: {
    package: 'dev.freshcart.app',
    adaptiveIcon: {
      backgroundColor: NATIVE_COLORS.brandDeep,
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    bundler: 'metro',
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-font',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: NATIVE_COLORS.brandDeep,
        dark: { backgroundColor: NATIVE_COLORS.darkBg },
      },
    ],
    // Auth session storage (FC-13). Keeps SecureStore out of Android Auto Backup: a restored
    // copy could not be decrypted on the new device and would break sign-in.
    ['expo-secure-store', { configureAndroidBackup: true }],
    // Native crash reporting and source-map upload in EAS builds. The upload needs
    // SENTRY_AUTH_TOKEN (a CI/EAS secret, never in the repo); without it the build still
    // succeeds, just without readable stack traces.
    [
      '@sentry/react-native/expo',
      {
        organization: process.env.SENTRY_ORG,
        project: process.env.SENTRY_PROJECT_MOBILE,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
});
