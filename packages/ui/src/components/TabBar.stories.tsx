import { House, ReceiptText, Search, ShoppingCart, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { TabBar, type TabBarItem } from './TabBar';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const ITEMS: TabBarItem[] = [
  { key: 'home', label: 'Home', icon: House },
  { key: 'search', label: 'Search', icon: Search },
  { key: 'cart', label: 'Cart', icon: ShoppingCart },
  { key: 'orders', label: 'Orders', icon: ReceiptText },
  { key: 'account', label: 'Account', icon: UserRound },
];

const withCart = (count: number) =>
  ITEMS.map((i) =>
    i.key === 'cart' ? { ...i, badge: { count, accessibilityLabel: `${count} items` } } : i,
  );

const meta = {
  title: 'Components/TabBar',
  component: TabBar,
  args: { items: ITEMS, activeKey: 'home', onPress: fn(), bottomInset: 0 },
} satisfies Meta<typeof TabBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = {};
export const CartWithItems: Story = { args: { items: withCart(3), activeKey: 'cart' } };
export const ManyItems: Story = { args: { items: withCart(120), activeKey: 'account' } };

function Switching() {
  const [active, setActive] = useState('home');
  return <TabBar items={withCart(2)} activeKey={active} onPress={setActive} bottomInset={0} />;
}

/** Storybook runs on web, so this shows the iOS style; Android adds a pill behind the icon. */
export const Interactive: Story = { render: () => <Switching /> };
