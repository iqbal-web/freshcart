import { useColorScheme } from 'react-native';

import { colors, type ColorScheme, type ColorToken } from '../tokens';

/**
 * Hex values of the colour tokens for the current system scheme. For props that cannot take
 * a class name (icon `color`, `ActivityIndicator`, `android_ripple`); everything else uses
 * NativeWind classes.
 */
export function useThemeColors(): Readonly<Record<ColorToken, string>> {
  const scheme: ColorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return colors[scheme];
}
