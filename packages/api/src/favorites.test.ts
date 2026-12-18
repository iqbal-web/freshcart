import { fakeQueryClient } from '../test/fakeQuery';

import {
  FavoriteError,
  addFavorite,
  fetchFavorites,
  removeFavorite,
  wishlistToCart,
} from './favorites';
import { FAVORITE_SELECT, type ProductRow } from './mappers';

const USER = '00000000-0000-4000-8000-000000000003';
const P = '00000000-0000-4000-8000-000000000001';

const productRow = (): ProductRow => ({
  id: P,
  category_id: '00000000-0000-4000-8000-0000000000c1',
  name: 'Avocado',
  slug: 'avocado',
  unit: 'each',
  price_cents: 149,
  compare_at_cents: null,
  image_url: null,
  inventory: { stock_qty: 5, reserved_qty: 2 },
});

describe('fetchFavorites', () => {
  it('reads the newest saved first, with the price when saved', async () => {
    const product = productRow();
    const { client, calls } = fakeQueryClient({
      data: [{ saved_price_cents: 250, created_at: '2026-12-18T08:00:00Z', product }],
      error: null,
    });
    const favorites = await fetchFavorites(client);

    expect(calls).toEqual([
      ['from', 'favorites'],
      ['select', FAVORITE_SELECT],
      ['order', 'created_at', { ascending: false }],
    ]);
    expect(favorites).toHaveLength(1);
    expect(favorites[0]).toMatchObject({
      savedPriceCents: 250,
      product: { id: P, priceCents: 149 },
    });
  });

  it('leaves out products no longer sold', async () => {
    const { client } = fakeQueryClient({
      data: [{ saved_price_cents: 250, created_at: '2026-12-18T08:00:00Z', product: null }],
      error: null,
    });
    await expect(fetchFavorites(client)).resolves.toEqual([]);
  });

  it('throws a FavoriteError when PostgREST fails', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(fetchFavorites(client)).rejects.toBeInstanceOf(FavoriteError);
  });
});

describe('addFavorite', () => {
  it('saves the product at its price now, keeping the first save', async () => {
    const { client, calls } = fakeQueryClient({ data: null, error: null });
    await addFavorite(client, USER, { id: 'p1', priceCents: 199 });
    expect(calls).toEqual([
      ['from', 'favorites'],
      [
        'upsert',
        { user_id: USER, product_id: 'p1', saved_price_cents: 199 },
        { onConflict: 'user_id,product_id', ignoreDuplicates: true },
      ],
    ]);
  });

  it('throws when the write fails', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(addFavorite(client, USER, { id: 'p1', priceCents: 1 })).rejects.toBeInstanceOf(
      FavoriteError,
    );
  });
});

describe('removeFavorite', () => {
  it('deletes the saved product', async () => {
    const { client, calls } = fakeQueryClient({ data: null, error: null });
    await removeFavorite(client, 'p1');
    expect(calls).toEqual([['from', 'favorites'], ['delete'], ['eq', 'product_id', 'p1']]);
  });
});

describe('wishlistToCart', () => {
  it('adds the saved products in one call and says what went in', async () => {
    const result = { added: [{ productId: P, qty: 1 }], unavailable: [] };
    const { client, calls } = fakeQueryClient({ data: result, error: null });
    await expect(wishlistToCart(client)).resolves.toEqual(result);
    expect(calls).toEqual([['rpc', 'wishlist_to_cart', undefined]]);
  });

  it('rejects an answer of the wrong shape', async () => {
    const { client } = fakeQueryClient({ data: { added: 'all' }, error: null });
    await expect(wishlistToCart(client)).rejects.toBeInstanceOf(FavoriteError);
  });
});
