import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text, View } from 'react-native';

import { ListRow } from './ListRow';

const Icon = () => <View />;

describe('ListRow', () => {
  it('is a button named by title and meta when pressable', async () => {
    const onPress = jest.fn();
    await render(<ListRow title="Addresses" meta="2 saved" chevron={Icon} onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Addresses, 2 saved' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is not a button without onPress', async () => {
    await render(<ListRow title="Version" right={<Text>1.0.0</Text>} />);
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
    expect(screen.getByText('Version')).toBeOnTheScreen();
    expect(screen.getByText('1.0.0')).toBeOnTheScreen();
  });
});
