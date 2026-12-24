'use client';

import { useState } from 'react';

import type { BoardMove, BoardOrder, BoardStatus } from '@freshcart/types';

import { useBoardRealtime } from '../hooks/useBoardRealtime';
import { useMoveOrder, useMovingOrderIds } from '../hooks/useMoveOrder';
import { useOrderBoard } from '../hooks/useOrderBoard';
import { COLUMNS, COLUMN_TITLES, canDrop, groupByStatus, moveErrorMessage } from '../logic/board';

import { OrderCard } from './OrderCard';

/**
 * The orders board (FC-35, US-60, docs/05 §8): a column per status with its count, cards that
 * move one step forward, by button or by dragging into the next column, kept live by Realtime.
 * Moves are announced to screen readers, and focus follows the moved card so a keyboard user
 * can keep going.
 */
export function OrderBoard({ initialCards }: { initialCards: BoardOrder[] }) {
  const { data: cards } = useOrderBoard(initialCards);
  useBoardRealtime();
  const moving = useMovingOrderIds();
  const [focusId, setFocusId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState<BoardOrder | null>(null);
  const [over, setOver] = useState<BoardStatus | null>(null);

  const numberOf = (orderId: string) => cards.find((c) => c.id === orderId)?.number ?? 'The order';
  const move = useMoveOrder({
    onMoved: (m) => setAnnouncement(`${numberOf(m.orderId)} moved to ${COLUMN_TITLES[m.to]}.`),
    onRefused: (m, e) => setError(moveErrorMessage(e.code, numberOf(m.orderId))),
  });

  const startMove = (m: BoardMove) => {
    setError('');
    setFocusId(m.orderId);
    move.mutate(m);
  };

  const endDrag = () => {
    setDragging(null);
    setOver(null);
  };

  const columns = groupByStatus(cards);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-title text-ink">Orders</h1>
        <p className="text-body text-ink-muted">
          Paid orders to pick and deliver, earliest delivery first. Delivered shows the last 24
          hours. Drag a card to the next column or use its button. The board updates by itself.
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
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((status) => {
          const titleId = `column-${status}`;
          const list = columns[status];
          // Only the column right after the dragged card's own takes the drop.
          const target = dragging !== null && canDrop(dragging.status, status) ? dragging : null;
          const targetStyle =
            target === null
              ? 'outline-transparent'
              : over === status
                ? 'outline-brand'
                : 'outline-dashed outline-brand';
          return (
            // Dropping only adds to the cards' "Move to …" buttons (ADR-049).
            // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- see above
            <section
              key={status}
              aria-labelledby={titleId}
              onDragOver={(e) => {
                if (target === null) return;
                // Cancelling dragover is what lets the column accept the drop.
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (over !== status) setOver(status);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null);
              }}
              onDrop={(e) => {
                if (target === null) return;
                e.preventDefault();
                endDrag();
                startMove({ orderId: target.id, from: target.status, to: status });
              }}
              className={`flex flex-col gap-3 rounded-lg bg-surface-soft p-3 outline outline-2 ${targetStyle}`}
            >
              <h2 id={titleId} className="flex items-center justify-between text-label text-ink">
                <span>{COLUMN_TITLES[status]}</span>{' '}
                <span className="rounded-full bg-surface px-2 text-caption text-ink-muted">
                  {list.length}
                  <span className="sr-only">{list.length === 1 ? ' order' : ' orders'}</span>
                </span>
              </h2>
              {target !== null ? (
                <p className="text-caption text-ink">
                  Drop to move {target.number} to {COLUMN_TITLES[status]}
                </p>
              ) : null}
              {list.length === 0 ? (
                <p className="text-caption text-ink-muted">No orders</p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {list.map((card) => (
                    <li key={card.id}>
                      <OrderCard
                        card={card}
                        saving={moving.includes(card.id)}
                        focus={focusId === card.id}
                        onMove={startMove}
                        onDragStart={setDragging}
                        onDragEnd={endDrag}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
