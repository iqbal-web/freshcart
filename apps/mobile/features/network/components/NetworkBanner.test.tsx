import { onlineManager, type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react-native';

import { NetworkBanner } from './NetworkBanner';

import { SET_ACCOUNT_CART_QTY } from '@/features/cart/mutationKeys';
import { createTestQueryClient } from '@/test/queryClient';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');

function renderBanner(client = createTestQueryClient()) {
  return render(
    <QueryClientProvider client={client}>
      <NetworkBanner />
    </QueryClientProvider>,
  );
}

/** A queued account cart write, as an offline tap leaves behind. */
function queueCartWrite(client: QueryClient) {
  void client
    .getMutationCache()
    .build(client, {
      mutationKey: SET_ACCOUNT_CART_QTY,
      mutationFn: () => new Promise<number>(() => undefined),
    })
    .execute(undefined);
}

afterEach(() => onlineManager.setOnline(true));

describe('NetworkBanner (US-15)', () => {
  it('is hidden online', async () => {
    await renderBanner();
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
  });

  it('says the app is offline and counts queued cart changes', async () => {
    const client = createTestQueryClient();
    await renderBanner(client);
    await act(async () => onlineManager.setOnline(false));
    expect(
      screen.getByRole('alert', { name: "You're offline. Showing saved data." }),
    ).toBeOnTheScreen();

    // TanStack batches cache notifications on a timer, so wait for the count to arrive.
    await act(async () => queueCartWrite(client));
    expect(
      await screen.findByRole('alert', {
        name: "You're offline. 1 cart change will sync when you're back online.",
      }),
    ).toBeOnTheScreen();

    await act(async () => onlineManager.setOnline(true));
    expect(await screen.findByLabelText('Syncing 1 cart change…')).toBeOnTheScreen();
  });
});
