import type { StorybookConfig } from '@storybook/react-native-web-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.tsx'],
  addons: ['@storybook/addon-a11y'],
  framework: {
    name: '@storybook/react-native-web-vite',
    options: {
      // NativeWind's JSX runtime turns className into styles on react-native-web.
      pluginReactOptions: { jsxImportSource: 'nativewind' },
      modulesToTranspile: ['nativewind', 'react-native-css-interop'],
    },
  },
  core: { disableTelemetry: true },
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    resolve: {
      ...viteConfig.resolve,
      alias: [
        // Same icons and props, rendered as DOM <svg>: react-native-svg's native path cannot run
        // on the web (it needs the React Native asset registry).
        { find: /^lucide-react-native$/, replacement: 'lucide-react' },
        ...(Array.isArray(viteConfig.resolve?.alias) ? viteConfig.resolve.alias : []),
      ],
    },
  }),
};

export default config;
