import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import type { BoardOrder } from '@freshcart/types';

import { makeBoardOrder } from '../testing/factories';

import { OrderBoard } from './OrderBoard';

import { makeQueryClient } from '@/lib/queryClient';

type RpcResult = { data: unknown; error: { message: string } | null };

const mockRpc = jest.fn<Promise<RpcResult>, [string, unknown?]>();
let mockRealtime: (() => void) | undefined;
const mockRemoveChannel = jest.fn();

jest.mock('@/lib/supabase/browser', () => {
  const channel = {
    on: (_type: string, _filter: unknown, handler: () => void) => {
      mockRealtime = handler;
      return channel;
    },
    subscribe: () => channel,
  };
  const client = {
    rpc: (fn: string, args?: unknown) => mockRpc(fn, args),
    channel: () => channel,
    removeChannel: (c: unknown) => mockRemoveChannel(c),
  };
  return { getBrowserSupabase: () => client };
});

const paid = makeBoardOrder({ number: 'FC-1001', status: 'paid' });
const picking = makeBoardOrder({ number: 'FC-1002', status: 'picking', customerName: null });
const delivered = makeBoardOrder({ number: 'FC-1003', status: 'delivered', itemCount: 1 });

function column(name: string) {
  return screen.getByRole('region', { name: new RegExp(`^${name}`) });
}

function showBoard(cards: BoardOrder[] = [paid, picking, delivered]) {
  const queryClient = makeQueryClient();
  const view = render(
    <QueryClientProvider client={queryClient}>
      <OrderBoard initialCards={cards} />
    </QueryClientProvider>,
  );
  return { ...view, queryClient };
}

beforeEach(() => {
  mockRpc.mockReset();
  mockRealtime = undefined;
});

describe('OrderBoard', () => {
  it('shows a column per status with its count, and each card in its column', () => {
    showBoard();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Paid 1 order',
      'Picking 1 order',
      'Out for delivery 0 orders',
      'Delivered 1 order',
    ]);
    expect(within(column('Paid')).getByRole('heading', { name: 'FC-1001' })).toBeInTheDocument();
    expect(within(column('Picking')).getByText('No name given')).toBeInTheDocument();
    expect(within(column('Out for delivery')).getByText('No orders')).toBeInTheDocument();
    expect(within(column('Paid')).getByText('3 items · Cash')).toBeInTheDocument();
    expect(within(column('Paid')).getByText('$15.00')).toBeInTheDocument();
    expect(within(column('Paid')).getByText('Fri 18 Dec, 10:00–12:00')).toBeInTheDocument();
  });

  it('offers the next step on every card but the delivered ones', () => {
    showBoard();
    expect(screen.getByRole('button', { name: 'Move to Picking: FC-1001' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Move to Out for delivery: FC-1002' }),
    ).toBeInTheDocument();
    expect(within(column('Delivered')).queryByRole('button')).not.toBeInTheDocument();
  });

  it('moves a card at once, saves the move, announces it and focuses the card', async () => {
    let finish: (r: RpcResult) => void = () => undefined;
    mockRpc.mockImplementation((fn) =>
      fn === 'move_order'
        ? new Promise((resolve) => (finish = resolve))
        : Promise.resolve({
            data: [{ ...paid, status: 'picking' }, picking, delivered],
            error: null,
          }),
    );
    showBoard();

    fireEvent.click(screen.getByRole('button', { name: 'Move to Picking: FC-1001' }));

    const card = await within(column('Picking')).findByRole('article', { name: 'FC-1001' });
    expect(card).toHaveFocus();
    expect(within(card).getByRole('button', { name: /FC-1001/ })).toBeDisabled();
    expect(mockRpc).toHaveBeenCalledWith('move_order', {
      p_order: paid.id,
      p_from: 'paid',
      p_to: 'picking',
    });

    await act(async () => finish({ data: null, error: null }));
    expect(await screen.findByText('FC-1001 moved to Picking.')).toBeInTheDocument();
    await waitFor(() => expect(mockRpc).toHaveBeenCalledWith('order_board', undefined));
  });

  it('puts the card back and explains when someone else moved it first', async () => {
    mockRpc.mockImplementation((fn) =>
      Promise.resolve(
        fn === 'move_order'
          ? { data: null, error: { message: 'stale_status' } }
          : { data: [paid, picking, delivered], error: null },
      ),
    );
    showBoard();

    fireEvent.click(screen.getByRole('button', { name: 'Move to Picking: FC-1001' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'FC-1001 had already moved. The board now shows where it is.',
    );
    expect(within(column('Paid')).getByRole('article', { name: 'FC-1001' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  describe('dragging', () => {
    function fakeTransfer() {
      return { setData: jest.fn(), effectAllowed: 'none', dropEffect: 'none' };
    }

    function card(number: string) {
      return screen.getByRole('article', { name: number });
    }

    it('lets only cards with a next step be picked up', () => {
      showBoard();
      expect(card('FC-1001')).toHaveAttribute('draggable', 'true');
      expect(card('FC-1003')).toHaveAttribute('draggable', 'false');
    });

    it('marks the next column and moves the card when dropped there', async () => {
      mockRpc.mockImplementation((fn) =>
        Promise.resolve(
          fn === 'move_order'
            ? { data: null, error: null }
            : { data: [{ ...paid, status: 'picking' }, picking, delivered], error: null },
        ),
      );
      showBoard();
      const transfer = fakeTransfer();

      fireEvent.dragStart(card('FC-1001'), { dataTransfer: transfer });

      expect(transfer.setData).toHaveBeenCalledWith('application/x-freshcart-order', paid.id);
      expect(within(column('Picking')).getByText('Drop to move FC-1001 to Picking')).toBeVisible();
      expect(screen.getAllByText(/^Drop to move/)).toHaveLength(1);
      // A cancelled dragover is how a column says it takes the drop.
      expect(fireEvent.dragOver(column('Picking'), { dataTransfer: transfer })).toBe(false);
      fireEvent.drop(column('Picking'), { dataTransfer: transfer });

      expect(
        await within(column('Picking')).findByRole('article', { name: 'FC-1001' }),
      ).toHaveFocus();
      expect(screen.queryByText(/^Drop to move/)).not.toBeInTheDocument();
      expect(mockRpc).toHaveBeenCalledWith('move_order', {
        p_order: paid.id,
        p_from: 'paid',
        p_to: 'picking',
      });
      expect(await screen.findByText('FC-1001 moved to Picking.')).toBeInTheDocument();
    });

    it('refuses a drop on any other column', () => {
      showBoard();
      const transfer = fakeTransfer();

      fireEvent.dragStart(card('FC-1001'), { dataTransfer: transfer });

      expect(fireEvent.dragOver(column('Out for delivery'), { dataTransfer: transfer })).toBe(true);
      expect(fireEvent.dragOver(column('Paid'), { dataTransfer: transfer })).toBe(true);
      fireEvent.drop(column('Out for delivery'), { dataTransfer: transfer });
      expect(mockRpc).not.toHaveBeenCalledWith('move_order', expect.anything());
      expect(within(column('Paid')).getByRole('article', { name: 'FC-1001' })).toBeInTheDocument();
    });

    it('clears the drop hint when the drag is called off', () => {
      showBoard();
      fireEvent.dragStart(card('FC-1001'), { dataTransfer: fakeTransfer() });
      fireEvent.dragEnd(card('FC-1001'));
      expect(screen.queryByText(/^Drop to move/)).not.toBeInTheDocument();
    });
  });

  it('refetches when Realtime reports a change, and unsubscribes on leaving', async () => {
    const fresh = makeBoardOrder({ number: 'FC-1009', status: 'paid' });
    mockRpc.mockResolvedValue({ data: [paid, fresh, picking, delivered], error: null });
    const { unmount } = showBoard();

    act(() => mockRealtime?.());

    expect(
      await within(column('Paid')).findByRole('article', { name: 'FC-1009' }),
    ).toBeInTheDocument();
    unmount();
    expect(mockRemoveChannel).toHaveBeenCalled();
  });
});
