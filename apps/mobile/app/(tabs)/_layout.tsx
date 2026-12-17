import { Tabs } from 'expo-router/js-tabs';

import { AppTabBar } from '@/features/navigation/components/AppTabBar';
import { TABS } from '@/features/navigation/tabs';

/** Home, Search, Cart, Orders, Account (FC-14). Each tab has its own stack. */
export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <AppTabBar {...props} />} screenOptions={{ headerShown: false }}>
      {TABS.map(({ name, label }) => (
        <Tabs.Screen key={name} name={name} options={{ title: label }} />
      ))}
    </Tabs>
  );
}
