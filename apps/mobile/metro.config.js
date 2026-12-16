// SDK 52+ resolves monorepo packages without watchFolders / nodeModulesPaths overrides.
// getSentryExpoConfig is Expo's default config plus debug IDs, which tie uploaded source maps
// to each bundle so Sentry shows TypeScript lines instead of minified code.
const { getSentryExpoConfig } = require('@sentry/react-native/metro');
const { withNativeWind } = require('nativewind/metro');

const config = getSentryExpoConfig(__dirname);

module.exports = withNativeWind(config, { input: './global.css' });
