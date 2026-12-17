/**
 * Stack options shared by the five tab roots (docs/05 §3): no back button, iOS large title,
 * Android 22 pt app bar. Platform values come from @freshcart/ui, so no platform checks here.
 */
import { tabRootHeader } from '@freshcart/ui';

import type { NativeStackNavigationOptions } from 'expo-router';

export const tabRootScreenOptions: NativeStackNavigationOptions = {
  headerLargeTitle: tabRootHeader.largeTitle,
  headerTitleAlign: tabRootHeader.titleAlign,
  headerTitleStyle: tabRootHeader.titleStyle,
  headerLargeTitleStyle: tabRootHeader.largeTitleStyle,
  headerShadowVisible: false,
  headerLargeTitleShadowVisible: false,
};

/**
 * Screens pushed over the tabs (Product, Order details, Checkout…): a header with the platform
 * back button (iOS "‹ Back", Android ←). The root stack hides headers, so these opt back in.
 */
export const pushedScreenOptions: NativeStackNavigationOptions = {
  headerShown: true,
  headerBackTitle: 'Back',
  headerTitleAlign: tabRootHeader.titleAlign,
  headerTitleStyle: tabRootHeader.titleStyle,
  headerShadowVisible: false,
};
