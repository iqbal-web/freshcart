/** Jest stand-in for lib/secureStorage.ts: in-memory storage instead of SecureStore. */
import { memoryStorage } from '@/test/memoryStorage';

export const sessionStorage = memoryStorage();
export const flagStorage = memoryStorage();
export const cartStorage = memoryStorage();
