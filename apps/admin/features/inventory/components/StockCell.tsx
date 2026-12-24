'use client';

import { useState } from 'react';

import type { InventoryItem } from '@freshcart/types';

import { parseStock } from '../logic/stock';

type Props = {
  item: InventoryItem;
  /** True while this row's last edit is being saved. */
  saving: boolean;
  /** Saves the count; `done` runs once the save is accepted or refused. */
  onSave: (stockQty: number, done: () => void) => void;
};

/**
 * The stock count, edited in place (US-61). Enter or leaving the field saves a changed, valid
 * count; Escape puts the saved one back. A wrong value stays in the field with its reason.
 */
export function StockCell({ item, saving, onSave }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputId = `stock-${item.productId}`;
  const errorId = `${inputId}-error`;

  const reset = () => {
    setDraft(null);
    setError(null);
  };

  const commit = () => {
    if (draft === null) return;
    const parsed = parseStock(draft, item.reservedQty);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    if (parsed.value === item.stockQty) {
      reset();
      return;
    }
    // The typed count stays shown until the save settles, so the old one never flashes back
    // in between; after that the row shows what is saved, or the old count if refused.
    setDraft(String(parsed.value));
    onSave(parsed.value, () => setDraft(null));
  };

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="sr-only">
        Stock for {item.name}
      </label>
      <input
        id={inputId}
        inputMode="numeric"
        autoComplete="off"
        value={draft ?? String(item.stockQty)}
        readOnly={saving}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(e) => {
          setDraft(e.target.value);
          setError(null);
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            reset();
          }
        }}
        size={6}
        className="h-touch min-w-touch rounded-md border border-line bg-surface px-2 text-right text-body tabular-nums text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand aria-[invalid=true]:border-danger"
      />
      {error ? (
        <p id={errorId} className="text-caption text-danger">
          {error}
        </p>
      ) : saving ? (
        <p className="text-caption text-ink-muted">Saving…</p>
      ) : null}
    </div>
  );
}
