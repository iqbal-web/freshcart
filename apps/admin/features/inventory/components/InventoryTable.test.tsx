import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import type { InventoryItem } from '@freshcart/types';

import { makeInventoryItem } from '../testing/factories';

import { InventoryTable } from './InventoryTable';

import { makeQueryClient } from '@/lib/queryClient';

type Result = { data: unknown; error: { message: string } | null };

/** Every awaited query takes the next result; calls are recorded per query. */
const mockResults: Result[] = [];
const mockCalls: unknown[][] = [];

jest.mock('@/lib/supabase/browser', () => {
  const builder = (): Record<string, unknown> => {
    const calls: unknown[] = [];
    mockCalls.push(calls);
    const b: Record<string, unknown> = {
      then: (resolve: (r: Result) => unknown) =>
        Promise.resolve(mockResults.shift() ?? { data: [], error: null }).then(resolve),
    };
    for (const m of ['select', 'update', 'eq', 'lte', 'maybeSingle']) {
      b[m] = (...args: unknown[]) => {
        calls.push([m, ...args]);
        return b;
      };
    }
    return b;
  };
  const client = { from: () => builder() };
  return { getBrowserSupabase: () => client };
});

const milk = makeInventoryItem({
  name: 'Whole milk',
  category: 'Dairy',
  stockQty: 40,
  reservedQty: 3,
});
const apples = makeInventoryItem({
  name: 'Apples',
  category: 'Fruit',
  stockQty: 5,
  reservedQty: 0,
});
const brie = makeInventoryItem({
  name: 'Brie',
  category: 'Dairy',
  stockQty: 2,
  reservedQty: 2,
  isActive: false,
});

/** The rows as PostgREST sends them, for a refetch. */
function asDbRows(items: InventoryItem[]) {
  return items.map((item) => ({
    product_id: item.productId,
    stock_qty: item.stockQty,
    reserved_qty: item.reservedQty,
    updated_at: item.updatedAt,
    products: {
      name: item.name,
      unit: item.unit,
      price_cents: item.priceCents,
      is_active: item.isActive,
      categories: { name: item.category },
    },
  }));
}

function showTable(items: InventoryItem[] = [milk, apples, brie]) {
  return render(
    <QueryClientProvider client={makeQueryClient()}>
      <InventoryTable initialItems={items} />
    </QueryClientProvider>,
  );
}

function rowOf(name: string) {
  const header = screen.getByRole('rowheader', { name: new RegExp(`^${name}`) });
  const row = header.closest('tr');
  if (!row) throw new Error(`No row for ${name}`);
  return row;
}

function stockInput(name: string) {
  return screen.getByRole('textbox', { name: `Stock for ${name}` });
}

beforeEach(() => {
  mockResults.length = 0;
  mockCalls.length = 0;
});

describe('InventoryTable', () => {
  it('lists products by name with their stock, reservations and what is left', () => {
    showTable();
    expect(screen.getAllByRole('rowheader').map((h) => h.textContent)).toEqual([
      'Apples1 kg',
      'Brie1 kg · Hidden from the shop',
      'Whole milk1 kg',
    ]);
    expect(screen.getByText('3 products')).toBeInTheDocument();
    expect(within(rowOf('Whole milk')).getByText('37')).toBeInTheDocument();
    expect(within(rowOf('Whole milk')).getByText('In stock')).toBeInTheDocument();
    expect(within(rowOf('Apples')).getByText('Low')).toBeInTheDocument();
    expect(within(rowOf('Brie')).getByText('Out of stock')).toBeInTheDocument();
    expect(stockInput('Whole milk')).toHaveValue('40');
  });

  it('sorts by a column, and says which way', () => {
    showTable();
    const stock = screen.getByRole('columnheader', { name: /Stock/ });
    expect(screen.getByRole('columnheader', { name: /Product/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    fireEvent.click(within(stock).getByRole('button'));
    expect(stock).toHaveAttribute('aria-sort', 'ascending');
    expect(screen.getAllByRole('rowheader')[0]).toHaveTextContent('Brie');
    fireEvent.click(within(stock).getByRole('button'));
    expect(stock).toHaveAttribute('aria-sort', 'descending');
    expect(screen.getAllByRole('rowheader')[0]).toHaveTextContent('Whole milk');
  });

  it('searches names and categories', () => {
    showTable();
    const search = screen.getByRole('searchbox', { name: 'Search products' });
    fireEvent.change(search, { target: { value: 'dairy' } });
    expect(screen.getAllByRole('rowheader')).toHaveLength(2);
    expect(screen.getByText('2 of 3 products match')).toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'zzz' } });
    expect(screen.getByText('No products match “zzz”.')).toBeInTheDocument();
  });

  it('pages through 50 products at a time', () => {
    const many = Array.from({ length: 60 }, (_, i) =>
      makeInventoryItem({ name: `Item ${String(i).padStart(2, '0')}` }),
    );
    showTable(many);
    expect(screen.getAllByRole('rowheader')).toHaveLength(50);
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getAllByRole('rowheader')).toHaveLength(10);
    expect(screen.getAllByRole('rowheader')[0]).toHaveTextContent('Item 50');
  });

  it('saves a new count on Enter, shows it at once and announces it', async () => {
    mockResults.push({
      data: { stock_qty: 12, reserved_qty: 4, updated_at: '2026-12-18T09:00:00+00:00' },
      error: null,
    });
    showTable();
    const input = stockInput('Whole milk');

    fireEvent.change(input, { target: { value: '12' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(input).toHaveValue('12');
    expect(await screen.findByText('Stock for Whole milk saved: 12.')).toBeInTheDocument();
    // The saved row brings the reservations made meanwhile: 12 - 4 left.
    expect(within(rowOf('Whole milk')).getByText('8')).toBeInTheDocument();
    expect(mockCalls[0]).toEqual(
      expect.arrayContaining([
        ['eq', 'product_id', milk.productId],
        ['lte', 'reserved_qty', 12],
      ]),
    );
  });

  it('keeps a wrong value in the field with its reason, and sends nothing', () => {
    showTable();
    const input = stockInput('Whole milk');

    fireEvent.change(input, { target: { value: '-5' } });
    fireEvent.blur(input);

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Stock cannot be negative.');
    fireEvent.change(input, { target: { value: '2' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input).toHaveAccessibleDescription(
      'Placed orders hold 3, so stock cannot go below that.',
    );
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input).toHaveValue('40');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(mockCalls).toEqual([]);
  });

  it('puts the count back and explains when the save is refused', async () => {
    // The update changes nothing; the read shows orders now hold 25; the table refetches.
    mockResults.push(
      { data: null, error: null },
      { data: { stock_qty: 40, reserved_qty: 25, updated_at: milk.updatedAt }, error: null },
      { data: asDbRows([{ ...milk, reservedQty: 25 }, apples, brie]), error: null },
    );
    showTable();
    const input = stockInput('Whole milk');

    fireEvent.change(input, { target: { value: '10' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Whole milk: Placed orders hold 25, so stock cannot go below that.',
    );
    await waitFor(() => expect(stockInput('Whole milk')).toHaveValue('40'));
    expect(within(rowOf('Whole milk')).getByText('25')).toBeInTheDocument();
  });
});
