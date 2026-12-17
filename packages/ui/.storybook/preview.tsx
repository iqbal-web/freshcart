import './storybook.css';

import { Text, View } from 'react-native';

import { ColorSchemeProvider } from '../src/theme/ColorSchemeProvider';

import type { ColorScheme } from '../src/tokens';
import type { Decorator, Preview } from '@storybook/react-native-web-vite';

const SCHEMES: ColorScheme[] = ['light', 'dark'];

/** Every story renders twice, light and dark side by side (docs/05-design-guidelines.md §2). */
const withBothSchemes: Decorator = (Story) => (
  <View className="flex-row flex-wrap">
    {SCHEMES.map((scheme) => (
      <ColorSchemeProvider key={scheme} scheme={scheme} className="w-full bg-surface p-6 lg:w-1/2">
        <Text className="mb-4 font-sans text-caption text-ink-muted">{scheme}</Text>
        <Story />
      </ColorSchemeProvider>
    ))}
  </View>
);

const preview: Preview = {
  decorators: [withBothSchemes],
  parameters: {
    layout: 'fullscreen',
    a11y: { test: 'error' },
  },
};

export default preview;
