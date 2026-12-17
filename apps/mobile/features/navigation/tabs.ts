import { House, ReceiptText, Search, ShoppingCart, UserRound } from 'lucide-react-native';

import type { IconProps } from '@freshcart/ui';

import type { ComponentType } from 'react';

/** The five tabs, in order (docs/02 navigation map). `name` is the route under app/(tabs). */
export const TABS: readonly { name: string; label: string; icon: ComponentType<IconProps> }[] = [
  { name: '(home)', label: 'Home', icon: House },
  { name: 'search', label: 'Search', icon: Search },
  { name: 'cart', label: 'Cart', icon: ShoppingCart },
  { name: 'orders', label: 'Orders', icon: ReceiptText },
  { name: 'account', label: 'Account', icon: UserRound },
];
