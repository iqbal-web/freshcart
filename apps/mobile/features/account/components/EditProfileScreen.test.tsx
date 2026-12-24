import { fetchProfile, qk, updateProfile } from '@freshcart/api';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { Profile } from '@freshcart/types';

import { EditProfileScreen } from './EditProfileScreen';

import { useToastStore } from '@/features/feedback/toastStore';
import { createTestQueryClient } from '@/test/queryClient';

const USER = '00000000-0000-4000-8000-0000000000b1';
const mockBack = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ back: mockBack }) }));
jest.mock('@/features/auth/session', () => ({
  useSession: () => ({
    status: 'signedIn',
    session: { user: { id: '00000000-0000-4000-8000-0000000000b1', email: 'riya@example.com' } },
  }),
}));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  fetchProfile: jest.fn(),
  updateProfile: jest.fn(),
}));
// The offline banner is covered by its own tests.
jest.mock('@/features/network/components/NetworkBanner', () => ({ NetworkBanner: () => null }));

const profile: Profile = {
  id: USER,
  fullName: 'Riya Sen',
  phone: '+880 1711-000000',
  role: 'shopper',
  locale: 'en',
  notifyOrders: true,
};

async function showEditScreen() {
  const client = createTestQueryClient();
  client.setQueryData(qk.profile(), profile);
  await render(
    <QueryClientProvider client={client}>
      <EditProfileScreen />
    </QueryClientProvider>,
  );
  return client;
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ queue: [] });
  jest.mocked(fetchProfile).mockResolvedValue(profile);
  jest.mocked(updateProfile).mockResolvedValue(undefined);
});

const nameField = () => screen.getByLabelText('Full name');
const phoneField = () => screen.getByLabelText('Phone (optional, for the rider)');

it('starts with the saved name and phone, and shows the email', async () => {
  await showEditScreen();
  expect(nameField()).toHaveDisplayValue('Riya Sen');
  expect(phoneField()).toHaveDisplayValue('+880 1711-000000');
  expect(screen.getByText('riya@example.com')).toBeOnTheScreen();
});

it('saves, updates the cached profile and goes back with a toast', async () => {
  const client = await showEditScreen();
  // The read after saving never answers, so the cache shows what the save itself wrote.
  jest.mocked(fetchProfile).mockReturnValue(new Promise(() => undefined));
  await fireEvent.changeText(nameField(), '  Riya Sengupta ');
  await fireEvent.changeText(phoneField(), '');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  await waitFor(() => expect(mockBack).toHaveBeenCalled());
  expect(updateProfile).toHaveBeenCalledWith({}, USER, { fullName: 'Riya Sengupta', phone: null });
  expect(client.getQueryData<Profile>(qk.profile())).toMatchObject({
    fullName: 'Riya Sengupta',
    phone: null,
  });
  expect(useToastStore.getState().queue.at(-1)?.message).toBe('Profile saved');
});

it('checks the fields like sign up and sends nothing when invalid', async () => {
  await showEditScreen();
  await fireEvent.changeText(nameField(), 'R');
  await fireEvent.changeText(phoneField(), 'abc');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Enter your full name')).toBeOnTheScreen();
  expect(screen.getByText('Enter a valid phone number')).toBeOnTheScreen();
  expect(updateProfile).not.toHaveBeenCalled();
});

it('says when it cannot save, and stays', async () => {
  jest.mocked(updateProfile).mockRejectedValue(new Error('offline'));
  await showEditScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  expect(
    await screen.findByText("Couldn't save your profile. Check your connection and try again."),
  ).toBeOnTheScreen();
  expect(mockBack).not.toHaveBeenCalled();
});
