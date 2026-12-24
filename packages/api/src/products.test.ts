import { fakeQueryClient } from '../test/fakeQuery';

import {
  ADMIN_PRODUCT_SELECT,
  createProduct,
  fetchAdminProduct,
  fetchAdminProducts,
  productImagePath,
  productImageProblem,
  replaceProductImage,
  updateProduct,
  type ProductImageFile,
} from './products';

const ID = '99999999-0000-4000-8000-000000000001';
const CATEGORY = '99999999-0000-4000-8000-0000000000c1';
const BASE = 'http://127.0.0.1:54321/storage/v1/object/public/product-images/';

const row = {
  id: ID,
  category_id: CATEGORY,
  name: 'Crunchy pears',
  slug: 'crunchy-pears',
  unit: '1 kg',
  price_cents: 249,
  compare_at_cents: null,
  description: null,
  image_url: null,
  is_active: false,
  categories: { name: 'Fruit & veg' },
};

const input = {
  categoryId: CATEGORY,
  name: 'Crunchy pears',
  unit: '1 kg',
  priceCents: 249,
  compareAtCents: null,
  description: null,
  isActive: true,
};

describe('reading products', () => {
  it('lists every product by name, hidden ones too', async () => {
    const { client, calls } = fakeQueryClient({ data: [row], error: null });
    await expect(fetchAdminProducts(client)).resolves.toEqual([
      {
        id: ID,
        categoryId: CATEGORY,
        categoryName: 'Fruit & veg',
        name: 'Crunchy pears',
        slug: 'crunchy-pears',
        unit: '1 kg',
        priceCents: 249,
        compareAtCents: null,
        description: null,
        imageUrl: null,
        isActive: false,
      },
    ]);
    expect(calls).toEqual([
      ['from', 'products'],
      ['select', ADMIN_PRODUCT_SELECT],
      ['order', 'name'],
    ]);
  });

  it('reads one product, and null for a missing or malformed id', async () => {
    const found = fakeQueryClient({ data: row, error: null });
    await expect(fetchAdminProduct(found.client, ID)).resolves.toMatchObject({ id: ID });
    const missing = fakeQueryClient({ data: null, error: null });
    await expect(fetchAdminProduct(missing.client, ID)).resolves.toBeNull();
    const odd = fakeQueryClient({ data: row, error: null });
    await expect(fetchAdminProduct(odd.client, 'not-an-id')).resolves.toBeNull();
    expect(odd.calls).toEqual([]);
  });
});

describe('createProduct', () => {
  it('creates the product and its stock row in one call, leaving out empty optionals', async () => {
    const { client, calls } = fakeQueryClient({ data: ID, error: null });
    await expect(createProduct(client, input)).resolves.toBe(ID);
    expect(calls).toEqual([
      [
        'rpc',
        'create_product',
        {
          p_category: CATEGORY,
          p_name: 'Crunchy pears',
          p_unit: '1 kg',
          p_price_cents: 249,
          p_is_active: true,
        },
      ],
    ]);
  });

  it('sends the compare-at price and description when given', async () => {
    const { client, calls } = fakeQueryClient({ data: ID, error: null });
    await createProduct(client, { ...input, compareAtCents: 299, description: 'Sweet.' });
    expect(calls[0]?.[2]).toMatchObject({ p_compare_at_cents: 299, p_description: 'Sweet.' });
  });

  it('sends nothing for input that does not check out', async () => {
    const { client, calls } = fakeQueryClient({ data: ID, error: null });
    await expect(createProduct(client, { ...input, compareAtCents: 249 })).rejects.toMatchObject({
      code: 'invalid_product',
    });
    expect(calls).toEqual([]);
  });

  it.each([
    [{ message: 'not_admin' }, 'not_admin'],
    [{ message: 'category_not_found' }, 'category_not_found'],
    [{ message: 'violates check constraint', code: '23514' }, 'invalid_product'],
    [{ message: 'boom' }, 'unknown'],
  ])('names the refusal %j', async (error, code) => {
    const { client } = fakeQueryClient({ data: null, error });
    await expect(createProduct(client, input)).rejects.toMatchObject({ code });
  });
});

describe('updateProduct', () => {
  it('saves every field but the slug', async () => {
    const { client, calls } = fakeQueryClient({ data: { id: ID }, error: null });
    await updateProduct(client, ID, { ...input, description: 'Sweet.' });
    expect(calls).toEqual([
      ['from', 'products'],
      [
        'update',
        {
          category_id: CATEGORY,
          name: 'Crunchy pears',
          unit: '1 kg',
          price_cents: 249,
          compare_at_cents: null,
          description: 'Sweet.',
          is_active: true,
        },
      ],
      ['eq', 'id', ID],
      ['select', 'id'],
      ['maybeSingle'],
    ]);
  });

  it('says when no product changed, and when the category is gone', async () => {
    const none = fakeQueryClient({ data: null, error: null });
    await expect(updateProduct(none.client, ID, input)).rejects.toMatchObject({
      code: 'product_not_found',
    });
    const fk = fakeQueryClient({ data: null, error: { message: 'fk', code: '23503' } });
    await expect(updateProduct(fk.client, ID, input)).rejects.toMatchObject({
      code: 'category_not_found',
    });
  });
});

describe('product photos', () => {
  const file = (type: string, size: number) => ({ type, size }) as unknown as ProductImageFile;

  function withStorage(result: { data: unknown; error: unknown }, uploadError: unknown = null) {
    const fake = fakeQueryClient(result);
    const storage: unknown[][] = [];
    const bucket = {
      upload: (path: string, _file: unknown, options: unknown) => {
        storage.push(['upload', path, options]);
        return Promise.resolve({ data: uploadError ? null : { path }, error: uploadError });
      },
      getPublicUrl: (path: string) => ({ data: { publicUrl: `${BASE}${path}` } }),
      remove: (paths: string[]) => {
        storage.push(['remove', paths]);
        return Promise.resolve({ data: [], error: null });
      },
    };
    const client = Object.assign(fake.client, { storage: { from: () => bucket } });
    return { client, calls: fake.calls, storage };
  }

  it('accepts JPEG, PNG and WebP up to 2 MB', () => {
    expect(productImageProblem({ type: 'image/webp', size: 2 * 1024 * 1024 })).toBeNull();
    expect(productImageProblem({ type: 'image/gif', size: 10 })).toBe('image_type');
    expect(productImageProblem({ type: 'image/png', size: 2 * 1024 * 1024 + 1 })).toBe(
      'image_too_big',
    );
  });

  it('finds the object behind one of our public URLs only', () => {
    expect(productImagePath(`${BASE}${ID}/a%20b.jpg`)).toBe(`${ID}/a b.jpg`);
    expect(productImagePath('https://example.com/pear.jpg')).toBeNull();
    expect(productImagePath(null)).toBeNull();
  });

  it('uploads under a new name, points the product at it and removes the old photo', async () => {
    const { client, calls, storage } = withStorage({ data: { id: ID }, error: null });
    const url = await replaceProductImage(
      client,
      { id: ID, imageUrl: `${BASE}${ID}/old.png` },
      file('image/jpeg', 1000),
    );
    expect(url).toMatch(new RegExp(`^${BASE}${ID}/[a-z0-9]+-[a-z0-9]+\\.jpg$`));
    expect(storage[0]).toEqual([
      'upload',
      url.slice(BASE.length),
      { contentType: 'image/jpeg', upsert: false },
    ]);
    expect(calls).toContainEqual(['update', { image_url: url }]);
    expect(storage[1]).toEqual(['remove', [`${ID}/old.png`]]);
  });

  it('uploads nothing that would be refused', async () => {
    const { client, storage } = withStorage({ data: { id: ID }, error: null });
    await expect(
      replaceProductImage(client, { id: ID, imageUrl: null }, file('image/gif', 10)),
    ).rejects.toMatchObject({ code: 'image_type' });
    expect(storage).toEqual([]);
  });

  it('reports a failed upload, and removes the new photo if the product is gone', async () => {
    const failed = withStorage({ data: { id: ID }, error: null }, { message: 'nope' });
    await expect(
      replaceProductImage(failed.client, { id: ID, imageUrl: null }, file('image/png', 10)),
    ).rejects.toMatchObject({ code: 'upload_failed' });

    const gone = withStorage({ data: null, error: null });
    await expect(
      replaceProductImage(gone.client, { id: ID, imageUrl: null }, file('image/png', 10)),
    ).rejects.toMatchObject({ code: 'product_not_found' });
    expect(gone.storage[1]?.[0]).toBe('remove');
  });
});
