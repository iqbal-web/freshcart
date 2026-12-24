/**
 * Keeps the query cache and queued mutations on the device (FC-20, US-15; docs/02). Catalog,
 * cart and order data render on launch even offline, and cart changes made offline survive a
 * restart. AsyncStorage for now so the app runs in Expo Go; swapping to MMKV later only changes
 * `storage` here (ADR-032). Nothing secret is stored: the session stays in SecureStore.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';

import type { PersistQueryClientOptions } from '@tanstack/react-query-persist-client';

const DAY = 24 * 60 * 60 * 1000;

/** Bump when a cached shape changes, so old caches are dropped instead of misread. */
export const CACHE_VERSION = 'fc-cache-1';

export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'freshcart.queryCache',
  throttleTime: 1000,
});

export const persistOptions: Omit<PersistQueryClientOptions, 'queryClient'> = {
  persister: queryPersister,
  maxAge: DAY,
  buster: CACHE_VERSION,
};
