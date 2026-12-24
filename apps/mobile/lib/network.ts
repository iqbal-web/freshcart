/**
 * Tells TanStack Query when the device is online and when the app is in the foreground
 * (docs/02 offline flow). Offline, queries and mutations pause instead of failing; back online,
 * paused mutations replay in order and stale queries refetch.
 */
import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

let started = false;

export function startNetworkListeners(): void {
  if (started) return;
  started = true;

  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => {
      // isInternetReachable is null while unknown: trust the connection until it says false.
      setOnline(state.isConnected === true && state.isInternetReachable !== false);
    }),
  );

  // The web build already gets focus events from the browser.
  if (Platform.OS !== 'web') {
    AppState.addEventListener('change', (status) => focusManager.setFocused(status === 'active'));
  }
}
