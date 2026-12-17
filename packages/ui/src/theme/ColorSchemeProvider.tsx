import { vars } from 'nativewind';
import { createContext, use, type ReactNode } from 'react';
import { useColorScheme as useSystemColorScheme, View } from 'react-native';

import { themeVars, type ColorScheme } from '../tokens';

const ColorSchemeContext = createContext<ColorScheme | null>(null);

type Props = {
  scheme: ColorScheme;
  children: ReactNode;
  /** Classes for the wrapping view, e.g. "flex-1 bg-surface". */
  className?: string;
};

/**
 * Applies a colour scheme to a subtree: sets the `--fc-*` variables that token classes read,
 * and tells hooks such as `useThemeColors` which palette to use. The app root passes the
 * system scheme; Storybook renders a light and a dark subtree side by side.
 */
export function ColorSchemeProvider({ scheme, children, className = '' }: Props) {
  return (
    <ColorSchemeContext value={scheme}>
      <View style={vars(themeVars(scheme))} className={className}>
        {children}
      </View>
    </ColorSchemeContext>
  );
}

/** The nearest provider's scheme, else the system setting. */
export function useColorScheme(): ColorScheme {
  const provided = use(ColorSchemeContext);
  const system = useSystemColorScheme();
  return provided ?? (system === 'dark' ? 'dark' : 'light');
}
