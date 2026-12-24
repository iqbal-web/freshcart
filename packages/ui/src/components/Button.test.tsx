import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Button } from './Button';

describe('Button', () => {
  it('is announced as a button with its label and calls onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="Add to cart" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Add to cart' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('ignores presses and reports busy while loading, keeping the label', async () => {
    const onPress = jest.fn();
    await render(<Button label="Place order" onPress={onPress} loading />);
    const button = screen.getByRole('button', { name: 'Place order' });
    expect(button).toBeBusy();
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByText('Place order')).toBeOnTheScreen();
  });

  it('is disabled when disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Continue" onPress={onPress} disabled />);
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
  });

  it('renders the decorative icon (hidden from screen readers) only when not loading', async () => {
    const Icon = () => <Text>icon</Text>;
    const { rerender } = await render(<Button label="Save" onPress={jest.fn()} icon={Icon} />);
    expect(screen.getByText('icon', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByText('icon')).not.toBeOnTheScreen();
    await rerender(<Button label="Save" onPress={jest.fn()} icon={Icon} loading />);
    expect(screen.queryByText('icon', { includeHiddenElements: true })).not.toBeOnTheScreen();
  });

  it('wraps a long label instead of cutting it off (Bangla, large text)', async () => {
    const label = 'ফ্রি ডেলিভারির জন্য আরও $4.20 যোগ করুন';
    await render(<Button label={label} onPress={jest.fn()} />);
    expect(screen.getByText(label)).not.toHaveProp('numberOfLines');
    expect(screen.getByRole('button', { name: label })).toBeOnTheScreen();
  });
});
