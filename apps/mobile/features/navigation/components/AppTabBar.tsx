import { TabBar, type TabBarItem } from '@freshcart/ui';
import { useTranslation } from 'react-i18next';

import { TABS } from '../tabs';

import type { BottomTabBarProps } from 'expo-router/js-tabs';

import { useCartCount } from '@/features/cart/hooks/useCart';

/**
 * Connects the UI kit TabBar to Expo Router's tabs. Emits the standard tabPress event, so a
 * press on the current tab pops its stack to the root. The Cart tab shows the units in the cart.
 */
export function AppTabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const active = state.routes[state.index]?.name ?? '';
  const { t } = useTranslation();
  const cartCount = useCartCount();
  const items: TabBarItem[] = TABS.map(({ name, labelKey, icon }) => ({
    key: name,
    label: t(`tabs.${labelKey}`),
    icon,
    badge:
      name === 'cart'
        ? { count: cartCount, accessibilityLabel: t('common.itemCount', { count: cartCount }) }
        : undefined,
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
