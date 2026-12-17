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
