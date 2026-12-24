import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import type { AdminProduct, Category } from '@freshcart/types';

import { makeAdminProduct } from '../testing/factories';

import { ProductForm } from './ProductForm';

import { makeQueryClient } from '@/lib/queryClient';

type Result = { data: unknown; error: { message: string; code?: string } | null };

const mockRpc = jest.fn<Promise<Result>, [string, unknown]>();
const mockQuery = jest.fn<Promise<Result>, [unknown[]]>();
const mockUpload = jest.fn<Promise<Result>, [string]>();
const mockPush = jest.fn();
const mockReplace = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, refresh: jest.fn() }),
}));

jest.mock('@/lib/supabase/browser', () => {
  const builder = () => {
    const calls: unknown[] = [];
    const b: Record<string, unknown> = {
      then: (resolve: (r: Result) => unknown) => mockQuery(calls).then(resolve),
    };
    for (const m of ['select', 'update', 'eq', 'maybeSingle']) {
      b[m] = (...args: unknown[]) => {
        calls.push([m, ...args]);
        return b;
      };
    }
    return b;
  };
  const bucket = {
    upload: (path: string) => mockUpload(path),
    getPublicUrl: (path: string) => ({
      data: { publicUrl: `http://127.0.0.1/storage/v1/object/public/product-images/${path}` },
    }),
    remove: () => Promise.resolve({ data: [], error: null }),
  };
  const client = {
    rpc: (fn: string, args: unknown) => mockRpc(fn, args),
    from: () => builder(),
    storage: { from: () => bucket },
  };
  return { getBrowserSupabase: () => client };
});

const NEW_ID = '77777777-0000-4000-8000-0000000000aa';
const categories: Category[] = [
  {
    id: '77777777-0000-4000-8000-0000000000c1',
    parentId: null,
    name: 'Fruit & veg',
    slug: 'fruit',
    icon: null,
    sortOrder: 0,
  },
  {
    id: '77777777-0000-4000-8000-0000000000c2',
    parentId: null,
    name: 'Bakery',
    slug: 'bakery',
    icon: null,
    sortOrder: 1,
  },
];

function showForm(product: AdminProduct | null = null) {
  return render(
    <QueryClientProvider client={makeQueryClient()}>
      <ProductForm product={product} categories={categories} />
    </QueryClientProvider>,
  );
}

function fillNewProduct() {
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Crunchy pears' } });
  fireEvent.change(screen.getByLabelText('Category'), { target: { value: categories[0]?.id } });
  fireEvent.change(screen.getByLabelText('Unit'), { target: { value: '1 kg' } });
  fireEvent.change(screen.getByLabelText('Price ($)'), { target: { value: '2.49' } });
}

function choosePhoto(type: string, size = 1000) {
  const file = new File(['x'.repeat(10)], 'pear', { type });
  Object.defineProperty(file, 'size', { value: size });
  fireEvent.change(screen.getByLabelText('Photo, optional'), { target: { files: [file] } });
}

beforeAll(() => {
  URL.createObjectURL = jest.fn(() => 'blob:preview');
  URL.revokeObjectURL = jest.fn();
});

beforeEach(() => {
  jest.clearAllMocks();
  mockRpc.mockResolvedValue({ data: NEW_ID, error: null });
  mockQuery.mockResolvedValue({ data: { id: NEW_ID }, error: null });
  mockUpload.mockImplementation((path) => Promise.resolve({ data: { path }, error: null }));
});

describe('ProductForm', () => {
  it('marks and explains every wrong field, focuses the first, and sends nothing', () => {
    showForm();
    fireEvent.change(screen.getByLabelText('Price ($)'), { target: { value: '2,49' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add product' }));

    const name = screen.getByLabelText('Name');
    expect(name).toHaveFocus();
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name).toHaveAccessibleDescription('Enter the product name.');
    expect(screen.getByLabelText('Category')).toHaveAccessibleDescription('Choose a category.');
    expect(screen.getByLabelText('Price ($)')).toHaveAccessibleDescription(
      'Enter a price like 2.49, up to 99999.99. Like 2.49.',
    );
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it('adds a product, shown by default, and goes back to the list', async () => {
    showForm();
    fillNewProduct();
    fireEvent.click(screen.getByRole('button', { name: 'Add product' }));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith(`/products?saved=${NEW_ID}`));
    expect(mockRpc).toHaveBeenCalledWith('create_product', {
      p_category: categories[0]?.id,
      p_name: 'Crunchy pears',
      p_unit: '1 kg',
      p_price_cents: 249,
      p_is_active: true,
    });
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it('edits a product from its saved values, hidden and with a new photo', async () => {
    const product = makeAdminProduct({ name: 'Pears', priceCents: 249, compareAtCents: 299 });
    showForm(product);
    expect(screen.getByRole('heading', { name: 'Edit Pears' })).toBeInTheDocument();
    expect(screen.getByLabelText('Price ($)')).toHaveValue('2.49');
    expect(screen.getByLabelText('Was-price ($), optional')).toHaveValue('2.99');

    fireEvent.click(screen.getByLabelText('Show in the shop'));
    choosePhoto('image/png');
    expect(screen.getByRole('img', { name: 'Chosen photo' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith(`/products?saved=${product.id}`));
    expect(mockQuery.mock.calls[0]?.[0]).toContainEqual([
      'update',
      expect.objectContaining({ is_active: false, price_cents: 249, compare_at_cents: 299 }),
    ]);
    expect(mockUpload.mock.calls[0]?.[0]).toMatch(new RegExp(`^${product.id}/.+\\.png$`));
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it('refuses a photo of the wrong type before anything is sent', () => {
    showForm();
    fillNewProduct();
    choosePhoto('image/gif');
    const photo = screen.getByLabelText('Photo, optional');
    expect(photo).toHaveAttribute('aria-invalid', 'true');
    expect(photo).toHaveAccessibleDescription(/^Use a JPEG, PNG or WebP photo\./);

    fireEvent.click(screen.getByRole('button', { name: 'Add product' }));
    expect(photo).toHaveFocus();
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it('keeps a new product whose photo failed, and opens it to try again', async () => {
    mockUpload.mockResolvedValue({ data: null, error: { message: 'nope' } });
    showForm();
    fillNewProduct();
    choosePhoto('image/jpeg');
    fireEvent.click(screen.getByRole('button', { name: 'Add product' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Details saved. The photo did not upload. Try again.',
    );
    expect(mockReplace).toHaveBeenCalledWith(`/products/${NEW_ID}`);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('explains a refused save and stays on the form', async () => {
    mockRpc.mockResolvedValue({ data: null, error: { message: 'not_admin' } });
    showForm();
    fillNewProduct();
    fireEvent.click(screen.getByRole('button', { name: 'Add product' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/Sign in again as an admin/);
    expect(mockPush).not.toHaveBeenCalled();
  });
});
