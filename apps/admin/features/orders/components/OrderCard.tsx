'use client';

import { nextBoardStatus, type BoardMove, type BoardOrder } from '@freshcart/types';
import { formatMoney } from '@freshcart/ui/format';
import { useEffect, useRef } from 'react';

import { formatSlot, itemCountLabel, moveLabel } from '../logic/board';

type Props = {
  card: BoardOrder;
  /** True while this card's last move is being saved: it cannot move again yet. */
  saving: boolean;
  /** Focus the card, after the manager moved it with the keyboard into this column. */
  focus: boolean;
  onMove: (move: BoardMove) => void;
};

const PAY_LABEL = { cash: 'Cash', card: 'Card' } as const;

/** One order on the board (US-60): who, what, when, and the step forward. */
export function OrderCard({ card, saving, focus, onMove }: Props) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (focus) ref.current?.focus();
  }, [focus]);

  const next = nextBoardStatus(card.status);
  const label = moveLabel(card.status);
  const headingId = `order-${card.id}`;

  return (
    <article
      ref={ref}
      tabIndex={-1}
      aria-labelledby={headingId}
      className="flex flex-col gap-2 rounded-md border border-line bg-surface p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h3 id={headingId} className="text-label text-ink">
          {card.number}
        </h3>
        <p className="text-label text-ink">{formatMoney(card.totalCents)}</p>
      </div>
      <p className="text-caption text-ink">{card.customerName ?? 'No name given'}</p>
      <p className="text-caption text-ink-muted">
        {itemCountLabel(card.itemCount)} · {PAY_LABEL[card.payMethod]}
      </p>
      <p className="text-caption text-ink-muted">
        {formatSlot(card.slotStartsAt, card.slotEndsAt)}
      </p>
      {next !== null && label !== null ? (
        <button
          type="button"
          aria-label={`${label}: ${card.number}`}
          disabled={saving}
          onClick={() => onMove({ orderId: card.id, from: card.status, to: next })}
          className="mt-1 min-h-touch rounded-md bg-brand px-3 text-label text-on-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
        >
          {saving ? 'Saving…' : label}
        </button>
      ) : null}
    </article>
  );
}
