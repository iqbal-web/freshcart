import { updateProfile } from '@freshcart/api';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { useLanguageStore } from '../languageStore';

import { LanguagePicker } from './LanguagePicker';

import { createTestQueryClient } from '@/test/queryClient';

const USER = '00000000-0000-4000-8000-0000000000b1';
let mockStatus: 'signedIn' | 'signedOut' = 'signedOut';
jest.mock('@/features/auth/session', () => ({
  useSession: () =>
    mockStatus === 'signedIn'
      ? { status: 'signedIn', session: { user: { id: '00000000-0000-4000-8000-0000000000b1' } } }
      : { status: 'signedOut', session: null },
}));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  updateProfile: jest.fn(),
}));

const renderPicker = () =>
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <LanguagePicker />
    </QueryClientProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockStatus = 'signedOut';
  jest.mocked(updateProfile).mockResolvedValue(undefined);
});
afterEach(() => useLanguageStore.getState().setLanguage(null));

describe('LanguagePicker', () => {
  it('offers each language in its own script, with the current one selected', async () => {
    await renderPicker();
    expect(screen.getByText('Language')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'English' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'বাংলা' })).not.toBeSelected();
  });

  it('switches the whole app to Bangla, on the device only for a guest', async () => {
    await renderPicker();
    await fireEvent.press(screen.getByRole('button', { name: 'বাংলা' }));
    expect(await screen.findByText('ভাষা')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'বাংলা' })).toBeSelected();
    expect(useLanguageStore.getState().choice).toBe('bn');
    expect(updateProfile).not.toHaveBeenCalled();
  });

  it('also saves the choice on the profile when signed in (FC-32)', async () => {
    mockStatus = 'signedIn';
    await renderPicker();
    await fireEvent.press(screen.getByRole('button', { name: 'বাংলা' }));
    await waitFor(() => expect(updateProfile).toHaveBeenCalledWith({}, USER, { locale: 'bn' }));
  });

  it('keeps the new language when the profile write fails', async () => {
    mockStatus = 'signedIn';
    jest.mocked(updateProfile).mockRejectedValue(new Error('offline'));
    await renderPicker();
    await fireEvent.press(screen.getByRole('button', { name: 'বাংলা' }));
    await waitFor(() => expect(updateProfile).toHaveBeenCalled());
    expect(useLanguageStore.getState().choice).toBe('bn');
  });
});
