import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { TabBar, type TabBarItem } from './TabBar';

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
});
