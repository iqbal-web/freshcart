import { fireEvent, render, screen } from '@testing-library/react-native';
import { Animated, Text } from 'react-native';

import { TAB_LABEL_MAX_SCALE, TabBar, type TabBarItem } from './TabBar';

const Icon = () => <Text>•</Text>;
const ITEMS: TabBarItem[] = [
  { key: 'home', label: 'Home', icon: Icon },
  { key: 'cart', label: 'Cart', icon: Icon, badge: { count: 3, accessibilityLabel: '3 items' } },
  { key: 'account', label: 'Account', icon: Icon },
];

describe('TabBar', () => {
  it('announces every tab and which one is selected', async () => {
    await render(<TabBar items={ITEMS} activeKey="home" onPress={jest.fn()} bottomInset={0} />);
    expect(screen.getByRole('tab', { name: 'Home' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Account' })).not.toBeSelected();
  });

  it('reads the cart count with the tab name', async () => {
    await render(<TabBar items={ITEMS} activeKey="home" onPress={jest.fn()} bottomInset={0} />);
    expect(screen.getByRole('tab', { name: 'Cart, 3 items' })).toBeOnTheScreen();
  });

  it('hides a zero count', async () => {
    const items = ITEMS.map((i) =>
      i.key === 'cart' ? { ...i, badge: { count: 0, accessibilityLabel: '0 items' } } : i,
    );
    await render(<TabBar items={items} activeKey="home" onPress={jest.fn()} bottomInset={0} />);
    expect(screen.getByRole('tab', { name: 'Cart' })).toBeOnTheScreen();
  });

  it('reports presses by key', async () => {
    const onPress = jest.fn();
    await render(<TabBar items={ITEMS} activeKey="home" onPress={onPress} bottomInset={0} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Account' }));
    expect(onPress).toHaveBeenCalledWith('account');
  });

  it('bounces the badge when the count goes up, not when it goes down', async () => {
    const sequence = jest.spyOn(Animated, 'sequence');
    const withCount = (count: number) =>
      ITEMS.map((i) =>
        i.key === 'cart' ? { ...i, badge: { count, accessibilityLabel: `${count} items` } } : i,
      );
    const bar = (count: number) => (
      <TabBar items={withCount(count)} activeKey="home" onPress={jest.fn()} bottomInset={0} />
    );
    const { rerender } = await render(bar(3));
    expect(sequence).not.toHaveBeenCalled();

    await rerender(bar(4));
    expect(sequence).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('tab', { name: 'Cart, 4 items' })).toBeOnTheScreen();

    await rerender(bar(2));
    expect(sequence).toHaveBeenCalledTimes(1);
    sequence.mockRestore();
  });

  it('keeps labels on one line, growing at most to the cap with the font scale', async () => {
    await render(<TabBar items={ITEMS} activeKey="home" onPress={jest.fn()} bottomInset={0} />);
    for (const { label } of ITEMS) {
      expect(screen.getByText(label)).toHaveProp('maxFontSizeMultiplier', TAB_LABEL_MAX_SCALE);
    }
  });
});
