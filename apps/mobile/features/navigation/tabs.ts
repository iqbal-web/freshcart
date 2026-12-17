import { House, ReceiptText, Search, ShoppingCart, UserRound } from 'lucide-react-native';

import type { IconProps } from '@freshcart/ui';

import type { ComponentType } from 'react';

/** The five tabs, in order (docs/02 navigation map). `name` is the route under app/(tabs). */
/** The `tabs.*` key that names each tab. */
export type TabLabelKey = 'home' | 'search' | 'cart' | 'orders' | 'account';

export const TABS: readonly {
  name: string;
  labelKey: TabLabelKey;
  icon: ComponentType<IconProps>;
}[] = [
  { name: '(home)', labelKey: 'home', icon: House },
  { name: 'search', labelKey: 'search', icon: Search },
  { name: 'cart', labelKey: 'cart', icon: ShoppingCart },
  { name: 'orders', labelKey: 'orders', icon: ReceiptText },
  { name: 'account', labelKey: 'account', icon: UserRound },
];
