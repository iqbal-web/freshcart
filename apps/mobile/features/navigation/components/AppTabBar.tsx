import { TabBar, type TabBarItem } from '@freshcart/ui';

import { TABS } from '../tabs';

import type { BottomTabBarProps } from 'expo-router/js-tabs';

const ITEMS: TabBarItem[] = TABS.map(({ name, label, icon }) => ({ key: name, label, icon }));

/**
 * Connects the UI kit TabBar to Expo Router's tabs. Emits the standard tabPress event, so a
 * press on the current tab pops its stack to the root. The cart count badge joins in FC-18.
 */
export function AppTabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const active = state.routes[state.index]?.name ?? '';

  const routeFor = (name: string) => state.routes.find((r) => r.name === name);

  return (
    <TabBar
      items={ITEMS}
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
