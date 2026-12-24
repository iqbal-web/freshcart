'use client';

import { formatMoney } from '@freshcart/ui/format';
import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_text,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { useState } from 'react';

import type { InventoryItem } from '@freshcart/types';

import { useInventory } from '../hooks/useInventory';
import { useSavingProductIds, useSetStock } from '../hooks/useSetStock';
import { LEVEL_LABELS, availability, stockErrorMessage } from '../logic/stock';

import { StockCell } from './StockCell';

export const PAGE_SIZE = 50;

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { text: sortFn_text },
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: { includesString: filterFn_includesString },
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

const helper = createColumnHelper<typeof features, InventoryItem>();

const columns = helper.columns([
  helper.accessor('name', { header: 'Product', sortFn: 'text' }),
  helper.accessor('category', { header: 'Category', sortFn: 'text' }),
  helper.accessor('priceCents', { header: 'Price' }),
  helper.accessor('stockQty', { header: 'Stock' }),
  helper.accessor('reservedQty', { header: 'Reserved' }),
  helper.accessor((item) => availability(item).available, { id: 'available', header: 'Available' }),
]);

/** Only the text columns take part in the search. */
const SEARCHABLE = new Set(['name', 'category']);
const NUMERIC = new Set(['priceCents', 'stockQty', 'reservedQty', 'available']);

const LEVEL_STYLE = {
  out: 'text-danger',
  low: 'text-warning',
  in: 'text-ink-muted',
} as const;

const cellBase = 'border-b border-line px-3 py-2 align-top';

/**
 * The inventory table (FC-36, US-61, docs/05 §8): every product with its stock, sortable,
 * searchable and paged, with the stock count edited in place. Saves show at once, are announced
 * to screen readers, and go back with a reason if refused.
 */
export function InventoryTable({ initialItems }: { initialItems: InventoryItem[] }) {
  const { data: items } = useInventory(initialItems);
  const saving = useSavingProductIds();
  const [announcement, setAnnouncement] = useState('');
  const [error, setError] = useState('');

  const nameOf = (productId: string) =>
    items.find((item) => item.productId === productId)?.name ?? 'The product';
  const setStock = useSetStock({
    onSaved: (edit) =>
      setAnnouncement(`Stock for ${nameOf(edit.productId)} saved: ${edit.stockQty}.`),
    onRefused: (edit, e) =>
      setError(stockErrorMessage(e.code, nameOf(edit.productId), e.reservedQty)),
  });

  const table = useTable({
    features,
    columns,
    data: items,
    getRowId: (item) => item.productId,
    initialState: {
      sorting: [{ id: 'name', desc: false }],
      pagination: { pageIndex: 0, pageSize: PAGE_SIZE },
    },
    // A save changes the data; the manager stays on the page they are working through.
    autoResetPageIndex: false,
    enableSortingRemoval: false,
    // Every column sorts up first, so the lowest stock comes to the top.
    sortDescFirst: false,
    globalFilterFn: 'includesString',
    getColumnCanGlobalFilter: (column) => SEARCHABLE.has(column.id),
  });

  const search = String(table.state.globalFilter ?? '');
  const matching = table.getPrePaginatedRowModel().rows.length;
  const pageCount = Math.max(1, table.getPageCount());
  const page = table.state.pagination.pageIndex + 1;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-title text-ink">Inventory</h1>
        <p className="text-body text-ink-muted">
          Change a stock count and press Enter, or move to another field, to save it. Stock cannot
          go below what placed orders hold.
        </p>
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {error ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-md border border-danger bg-surface p-3"
        >
          <p className="text-body text-danger">{error}</p>
          <button
            type="button"
            onClick={() => setError('')}
            className="min-h-touch rounded-md px-3 text-label text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
          >
            Dismiss
          </button>
        </div>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-2">
          <label htmlFor="inventory-search" className="text-label text-ink">
            Search products
          </label>
          <input
            id="inventory-search"
            type="search"
            value={search}
            onChange={(e) => {
              table.setGlobalFilter(e.target.value);
              table.setPageIndex(0);
            }}
            className="h-button-md rounded-md border border-line bg-surface px-3 text-body text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
          />
        </div>
        <p className="text-caption text-ink-muted" aria-live="polite">
          {search ? `${matching} of ${items.length} products match` : `${items.length} products`}
        </p>
      </div>
      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">
            Stock by product, sorted by {sortedLabel(table.state.sorting)}. Page {page} of{' '}
            {pageCount}.
          </caption>
          <thead className="sticky top-0 z-10 bg-surface-soft">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={
                        sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none'
                      }
                      className={`${cellBase} text-label text-ink ${NUMERIC.has(header.column.id) ? 'text-right' : ''}`}
                    >
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex min-h-touch items-center gap-1 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                      >
                        <table.FlexRender header={header} />
                        <span aria-hidden="true" className="text-ink-muted">
                          {sorted === 'asc' ? '▲' : sorted === 'desc' ? '▼' : '↕'}
                        </span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => {
              const item = row.original;
              const { available, level } = availability(item);
              return (
                <tr key={row.id}>
                  <th scope="row" className={`${cellBase} font-normal`}>
                    <span className="block text-label text-ink">{item.name}</span>
                    <span className="block text-caption text-ink-muted">
                      {item.unit}
                      {item.isActive ? null : ' · Hidden from the shop'}
                    </span>
                  </th>
                  <td className={`${cellBase} text-body text-ink`}>{item.category}</td>
                  <td className={`${cellBase} text-right text-body tabular-nums text-ink`}>
                    {formatMoney(item.priceCents)}
                  </td>
                  <td className={`${cellBase} text-right`}>
                    <StockCell
                      item={item}
                      saving={saving.includes(item.productId)}
                      onSave={(stockQty, done) => {
                        setError('');
                        setStock.mutate(
                          { productId: item.productId, stockQty },
                          { onSettled: done },
                        );
                      }}
                    />
                  </td>
                  <td className={`${cellBase} text-right text-body tabular-nums text-ink`}>
                    {item.reservedQty}
                  </td>
                  <td className={`${cellBase} text-right`}>
                    <span className="block text-body tabular-nums text-ink">{available}</span>
                    <span className={`block text-caption ${LEVEL_STYLE[level]}`}>
                      {LEVEL_LABELS[level]}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {matching === 0 ? (
          <p className="p-4 text-body text-ink-muted">No products match “{search}”.</p>
        ) : null}
      </div>
      <nav aria-label="Inventory pages" className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
          className="min-h-touch rounded-md border border-line bg-surface px-4 text-label text-ink disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
        >
          Previous page
        </button>
        <p className="text-caption text-ink-muted">
          Page {page} of {pageCount}
        </p>
        <button
          type="button"
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
          className="min-h-touch rounded-md border border-line bg-surface px-4 text-label text-ink disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
        >
          Next page
        </button>
      </nav>
    </div>
  );
}

const COLUMN_NAMES: Record<string, string> = {
  name: 'product',
  category: 'category',
  priceCents: 'price',
  stockQty: 'stock',
  reservedQty: 'reserved',
  available: 'available',
};

function sortedLabel(sorting: readonly { id: string; desc: boolean }[]): string {
  const first = sorting[0];
  if (!first) return 'product';
  return `${COLUMN_NAMES[first.id] ?? first.id}, ${first.desc ? 'descending' : 'ascending'}`;
}
