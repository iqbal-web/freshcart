import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { colors } from '../tokens';

import { ColorSchemeProvider, useColorScheme } from './ColorSchemeProvider';
import { useThemeColors } from './useThemeColors';

function Probe() {
  const scheme = useColorScheme();
  const palette = useThemeColors();
  return <Text>{`${scheme} ${palette.brand}`}</Text>;
}

describe('ColorSchemeProvider', () => {
  it('falls back to the system scheme (light in tests)', async () => {
    await render(<Probe />);
    expect(screen.getByText(`light ${colors.light.brand}`)).toBeOnTheScreen();
  });

  it('overrides the scheme for its subtree', async () => {
    await render(
      <ColorSchemeProvider scheme="dark">
        <Probe />
      </ColorSchemeProvider>,
    );
    expect(screen.getByText(`dark ${colors.dark.brand}`)).toBeOnTheScreen();
  });
});
