import { TabBar, type TabBarItem } from '@freshcart/ui';

import { TABS } from '../tabs';

import type { BottomTabBarProps } from 'expo-router/js-tabs';

import { useCartCount } from '@/features/cart/hooks/useCart';

const itemsLabel = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`;

/**
 * Connects the UI kit TabBar to Expo Router's tabs. Emits the standard tabPress event, so a
 * press on the current tab pops its stack to the root. The Cart tab shows the units in the cart.
 */
export function AppTabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const active = state.routes[state.index]?.name ?? '';
  const cartCount = useCartCount();
  const items: TabBarItem[] = TABS.map(({ name, label, icon }) => ({
    key: name,
    label,
    icon,
    badge:
      name === 'cart' ? { count: cartCount, accessibilityLabel: itemsLabel(cartCount) } : undefined,
  }));

  const routeFor = (name: string) => state.routes.find((r) => r.name === name);

  return (
    <TabBar
      items={items}
      activeKey={active}
      bottomInset={insets.bottom}
      onPress={(name) => {
        const route = routeFor(name);
        if (!route) return;
        const event = emitter.emit({
          type: 'tabPress',
          target: route.key,
          canPreventDefault: true,
        });
        if (name !== active && !event.defaultPrevented) navigateToTab(route.key);
      }}
      onLongPress={(name) => {
        const route = routeFor(name);
        if (route) emitter.emit({ type: 'tabLongPress', target: route.key });
      }}
    />
  );
}
