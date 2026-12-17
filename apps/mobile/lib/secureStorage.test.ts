import { CHUNK_SIZE, chunkedStorage, type KeyValueStore } from './secureStorage';

function memoryStore() {
  const data = new Map<string, string>();
  const store: KeyValueStore = {
    getItemAsync: (key) => Promise.resolve(data.get(key) ?? null),
    setItemAsync: (key, value) => {
      data.set(key, value);
      return Promise.resolve();
    },
    deleteItemAsync: (key) => {
      data.delete(key);
      return Promise.resolve();
    },
  };
  return { data, store };
}

const KEY = 'sb-ref-auth-token';

describe('chunkedStorage', () => {
  it('returns null when nothing is stored', async () => {
    const { store } = memoryStore();
    await expect(chunkedStorage(store).getItem(KEY)).resolves.toBeNull();
  });

  it('round-trips a value larger than one chunk, keeping every chunk small', async () => {
    const { data, store } = memoryStore();
    const value = JSON.stringify({ token: 'x'.repeat(4000), name: 'রিয়া সেন' });
    await chunkedStorage(store).setItem(KEY, value);

    await expect(chunkedStorage(store).getItem(KEY)).resolves.toBe(value);
    const chunks = [...data.entries()].filter(([k]) => /\.\d+$/.test(k));
    expect(chunks.length).toBe(Math.ceil(value.length / CHUNK_SIZE));
    for (const [, chunk] of chunks) {
      expect(new TextEncoder().encode(chunk).length).toBeLessThanOrEqual(2048);
    }
  });

  it('deletes leftover chunks when the value shrinks', async () => {
    const { data, store } = memoryStore();
    const storage = chunkedStorage(store);
    await storage.setItem(KEY, 'x'.repeat(CHUNK_SIZE * 3));
    await storage.setItem(KEY, 'short');

    await expect(storage.getItem(KEY)).resolves.toBe('short');
    expect([...data.keys()].sort()).toEqual([`${KEY}.0`, `${KEY}.n`]);
  });

  it('treats a missing chunk as no value', async () => {
    const { data, store } = memoryStore();
    const storage = chunkedStorage(store);
    await storage.setItem(KEY, 'x'.repeat(CHUNK_SIZE * 2));
    data.delete(`${KEY}.1`);

    await expect(storage.getItem(KEY)).resolves.toBeNull();
  });

  it('removes every chunk and the count', async () => {
    const { data, store } = memoryStore();
    const storage = chunkedStorage(store);
    await storage.setItem(KEY, 'x'.repeat(CHUNK_SIZE * 2 + 1));
    await storage.removeItem(KEY);

    expect(data.size).toBe(0);
    await expect(storage.getItem(KEY)).resolves.toBeNull();
  });

  it('stores an empty string', async () => {
    const { store } = memoryStore();
    const storage = chunkedStorage(store);
    await storage.setItem(KEY, '');
    await expect(storage.getItem(KEY)).resolves.toBe('');
  });
});
