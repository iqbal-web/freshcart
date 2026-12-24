import { fetchAddresses, setDefaultAddress } from '@freshcart/api';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { Address } from '@freshcart/types';

import { AddressesScreen } from './AddressesScreen';

import { useToastStore } from '@/features/feedback/toastStore';
import { createTestQueryClient } from '@/test/queryClient';

let mockStatus = 'signedIn';
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, navigate: jest.fn() }) }));
jest.mock('@/features/auth/session', () => ({ useSession: () => ({ status: mockStatus }) }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');
jest.mock('@/features/network/components/NetworkBanner', () => ({ NetworkBanner: () => null }));
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  fetchAddresses: jest.fn(),
  setDefaultAddress: jest.fn(),
}));

const address = (n: number, label: string, isDefault: boolean): Address => ({
  id: `00000000-0000-4000-8000-0000000000a${n}`,
  label,
  line1: `${n} Market Street`,
  line2: null,
  city: 'Springfield',
  lat: null,
  lng: null,
  isDefault,
});
const home = address(1, 'Home', true);
const work = address(2, 'Work', false);

const fetchMock = jest.mocked(fetchAddresses);
const setDefaultMock = jest.mocked(setDefaultAddress);
/** A request still in flight, so the screen shows its optimistic state. */
const pending = <T,>() => new Promise<T>(() => undefined);

function renderScreen() {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AddressesScreen />
    </QueryClientProvider>,
  );
}

const card = (label: string, n: number) =>
  screen.getByRole('radio', { name: `${label}, ${n} Market Street, Springfield` });

beforeEach(() => {
  jest.clearAllMocks();
  mockStatus = 'signedIn';
  useToastStore.setState({ queue: [] });
  fetchMock.mockResolvedValue([home, work]);
});

describe('AddressesScreen (FC-22)', () => {
  it('lists saved addresses with the default chosen', async () => {
    await renderScreen();
    expect(await screen.findByLabelText('Default address')).toBeOnTheScreen();
    expect(card('Home', 1)).toBeChecked();
    expect(card('Work', 2)).not.toBeChecked();
  });

  it('moves the default at once and saves it', async () => {
    setDefaultMock.mockReturnValue(pending());
    await renderScreen();
    await screen.findByLabelText('Default address');

    await fireEvent.press(card('Work', 2));
    // The optimistic update lands once the mutation's onMutate has run, a tick after the press.
    await waitFor(() => expect(card('Work', 2)).toBeChecked());
    expect(card('Home', 1)).not.toBeChecked();
    expect(setDefaultMock).toHaveBeenCalledWith({}, work.id);
  });

  it('does nothing when the default is chosen again', async () => {
    await renderScreen();
    await screen.findByLabelText('Default address');
    await fireEvent.press(card('Home', 1));
    expect(setDefaultMock).not.toHaveBeenCalled();
  });

  it('rolls back and says so when saving fails', async () => {
    setDefaultMock.mockRejectedValue(new Error('offline'));
    fetchMock.mockResolvedValueOnce([home, work]).mockReturnValue(pending());
    await renderScreen();
    await screen.findByLabelText('Default address');

    await fireEvent.press(card('Work', 2));
    await waitFor(() => expect(card('Home', 1)).toBeChecked());
    expect(card('Work', 2)).not.toBeChecked();
    expect(useToastStore.getState().queue[0]?.message).toBe(
      "Couldn't change your default address. Check your connection and try again.",
    );
  });

  it('opens the add screen', async () => {
    await renderScreen();
    await fireEvent.press(await screen.findByRole('button', { name: 'Add address' }));
    expect(mockPush).toHaveBeenCalledWith('/addresses/new');
  });

  it('opens an address to edit or delete it (FC-32)', async () => {
    await renderScreen();
    await fireEvent.press(await screen.findByRole('button', { name: 'Edit Work' }));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/addresses/[id]',
      params: { id: '00000000-0000-4000-8000-0000000000a2' },
    });
  });

  it('says when there are no addresses yet and offers to add one', async () => {
    fetchMock.mockResolvedValue([]);
    await renderScreen();
    expect(await screen.findByText('No saved addresses yet')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Add address' }));
    expect(mockPush).toHaveBeenCalledWith('/addresses/new');
  });

  it('offers a retry when loading fails', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    await renderScreen();
    expect(await screen.findByText("Couldn't load your addresses")).toBeOnTheScreen();
    fetchMock.mockResolvedValue([home]);
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByLabelText('Default address')).toBeOnTheScreen();
  });

  it('asks a guest to sign in and never fetches', async () => {
    mockStatus = 'signedOut';
    await renderScreen();
    expect(screen.getByRole('header', { name: 'Sign in to see your addresses' })).toBeOnTheScreen();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
