import { fireEvent, render, screen } from '@testing-library/react-native';
import { View } from 'react-native';

import { colors } from '../tokens';

import { IconButton } from './IconButton';

const Heart = () => <View />;

describe('IconButton', () => {
  it('uses the required accessibility label as its name', async () => {
    const onPress = jest.fn();
    await render(
      <IconButton icon={Heart} accessibilityLabel="Add to wishlist" onPress={onPress} />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Add to wishlist' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('reports selected state for toggles', async () => {
    await render(
      <IconButton icon={Heart} accessibilityLabel="Saved" onPress={jest.fn()} selected />,
    );
    expect(screen.getByRole('button', { name: 'Saved' })).toBeSelected();
  });

  it('draws the brand variant icon in on-brand unless a colour is given', async () => {
    const Icon = jest.fn((_: { color?: string }) => <View />);
    await render(
      <>
        <IconButton icon={Icon} accessibilityLabel="Add" onPress={jest.fn()} variant="brand" />
        <IconButton icon={Icon} accessibilityLabel="Search" onPress={jest.fn()} />
      </>,
    );
    const colorsUsed = Icon.mock.calls.map(([props]) => props.color);
    expect(colorsUsed).toEqual([colors.light['on-brand'], colors.light.ink]);
  });

  it('pads smaller sizes to a 44 pt touch target', async () => {
    await render(
      <IconButton icon={Heart} accessibilityLabel="Close" onPress={jest.fn()} size={36} />,
    );
    expect(screen.getByRole('button', { name: 'Close' })).toHaveProp('hitSlop', 4);
  });

  it('does not call onPress when disabled', async () => {
    const onPress = jest.fn();
    await render(<IconButton icon={Heart} accessibilityLabel="Close" onPress={onPress} disabled />);
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});
