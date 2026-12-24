/**
 * Device storage for auth (FC-13, ADR-023). The Supabase session lives in SecureStore
 * (Keychain / Keystore), as docs/06-coding-standards.md requires.
 *
 * A session JSON is several KB, and some iOS releases reject SecureStore values above about
 * 2 KB (Expo sets no limit of its own). So the session is split into chunks under
 * `<key>.0`, `<key>.1`, … with the chunk count under `<key>.n`.
 */
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { AuthStorage } from '@freshcart/api';

/** The subset of expo-secure-store used here; injectable for tests. */
export type KeyValueStore = {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
};

/**
 * 600 UTF-16 units stay under 2 KB even if every character needs 3 bytes in UTF-8
 * (a Bangla name in the user metadata, for example).
 */
export const CHUNK_SIZE = 600;

const countKey = (key: string) => `${key}.n`;
const chunkKey = (key: string, i: number) => `${key}.${i}`;

async function readCount(store: KeyValueStore, key: string): Promise<number> {
  const raw = await store.getItemAsync(countKey(key));
  const n = raw === null ? 0 : Number(raw);
  return Number.isInteger(n) && n > 0 ? n : 0;
}

async function deleteChunks(store: KeyValueStore, key: string, from: number, to: number) {
  for (let i = from; i < to; i++) await store.deleteItemAsync(chunkKey(key, i));
}

export function chunkedStorage(store: KeyValueStore): AuthStorage {
  return {
    async getItem(key) {
      const n = await readCount(store, key);
      if (n === 0) return null;
      const parts: string[] = [];
      for (let i = 0; i < n; i++) {
        const part = await store.getItemAsync(chunkKey(key, i));
        // A half-written value is treated as no session, never as a corrupt one.
        if (part === null) return null;
        parts.push(part);
      }
      return parts.join('');
    },

    async setItem(key, value) {
      const previous = await readCount(store, key);
      const chunks: string[] = [];
      for (let i = 0; i < value.length; i += CHUNK_SIZE)
        chunks.push(value.slice(i, i + CHUNK_SIZE));
      if (chunks.length === 0) chunks.push('');
      for (const [i, chunk] of chunks.entries()) await store.setItemAsync(chunkKey(key, i), chunk);
      // The count goes last. A crash mid-write can leave old and new chunks mixed; Supabase
      // then cannot parse the session, treats it as signed out, and the user signs in again.
      await store.setItemAsync(countKey(key), String(chunks.length));
      await deleteChunks(store, key, chunks.length, previous);
    },

    async removeItem(key) {
      const n = await readCount(store, key);
      await store.deleteItemAsync(countKey(key));
      await deleteChunks(store, key, 0, n);
    },
  };
}

/** Small values (flags) in SecureStore, unchunked. */
export function plainStorage(store: KeyValueStore): AuthStorage {
  return {
    getItem: (key) => store.getItemAsync(key),
    setItem: (key, value) => store.setItemAsync(key, value),
    removeItem: (key) => store.deleteItemAsync(key),
  };
}

/** SecureStore is native-only; the web build (Storybook, `expo start --web`) uses localStorage. */
const webStorage: AuthStorage = {
  getItem: (key) => Promise.resolve(globalThis.localStorage?.getItem(key) ?? null),
  setItem: (key, value) => Promise.resolve(globalThis.localStorage?.setItem(key, value)),
  removeItem: (key) => Promise.resolve(globalThis.localStorage?.removeItem(key)),
};

const isWeb = Platform.OS === 'web';

/** Where the Supabase session is kept. */
export const sessionStorage: AuthStorage = isWeb ? webStorage : chunkedStorage(SecureStore);

/** A guest's cart lines (ids and quantities, not secret): chunked, as a long cart outgrows one key. */
export const cartStorage: AuthStorage = isWeb ? webStorage : chunkedStorage(SecureStore);

/** Where small auth flags (guest mode) are kept. */
export const flagStorage: AuthStorage = isWeb ? webStorage : plainStorage(SecureStore);
