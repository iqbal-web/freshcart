import { colors, type ColorToken } from '../tokens';

import { useColorScheme } from './ColorSchemeProvider';

/**
 * Hex values of the colour tokens for the current scheme (nearest `ColorSchemeProvider`, else
 * the system). For props that cannot take a class name (icon `color`, `ActivityIndicator`,
 * `android_ripple`); everything else uses NativeWind classes.
 */
export function useThemeColors(): Readonly<Record<ColorToken, string>> {
  return colors[useColorScheme()];
}
