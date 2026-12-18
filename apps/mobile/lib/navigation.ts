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
 * Screens pushed over the tabs (Product, Order details, Checkout…) or inside a tab (Wishlist,
 * Orders from Account…): a header with the platform back button (iOS "‹ Back", Android ←). The
 * root stack hides headers, so these opt back in. The back label is translated, so it is set on
 * each stack with `backTitleOptions` rather than here.
 */
export const pushedScreenOptions: NativeStackNavigationOptions = {
  headerShown: true,
  headerTitleAlign: tabRootHeader.titleAlign,
  headerTitleStyle: tabRootHeader.titleStyle,
  headerShadowVisible: false,
};

/**
 * The iOS back label in the app's language (US-51), for a stack's `screenOptions`: every screen
 * pushed on that stack shows it. Android shows only the arrow.
 */
export const backTitleOptions = (back: string): NativeStackNavigationOptions => ({
  headerBackTitle: back,
});
