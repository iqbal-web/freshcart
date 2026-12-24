import AsyncStorage from '@react-native-async-storage/async-storage';
import { act } from '@testing-library/react-native';

import { useLanguageStore } from './languageStore';

import i18n from '@/lib/i18n';

afterEach(async () => {
  act(() => useLanguageStore.getState().setLanguage(null));
  await AsyncStorage.clear();
});

describe('language store', () => {
  it('starts by following the device', () => {
    expect(useLanguageStore.getState().choice).toBeNull();
  });

  it('switches the app language and remembers the choice', async () => {
    act(() => useLanguageStore.getState().setLanguage('bn'));
    expect(i18n.resolvedLanguage).toBe('bn');
    const stored = await AsyncStorage.getItem('freshcart.language');
    expect(JSON.parse(stored ?? '{}')).toMatchObject({ state: { choice: 'bn' } });
  });

  it('goes back to the device language when the choice is cleared', () => {
    act(() => useLanguageStore.getState().setLanguage('bn'));
    act(() => useLanguageStore.getState().setLanguage(null));
    // The Jest device reports English.
    expect(i18n.resolvedLanguage).toBe('en');
  });

  it('applies a saved choice on launch', async () => {
    await AsyncStorage.setItem(
      'freshcart.language',
      JSON.stringify({ state: { choice: 'bn' }, version: 0 }),
    );
    await useLanguageStore.persist.rehydrate();
    expect(useLanguageStore.getState().choice).toBe('bn');
    expect(i18n.resolvedLanguage).toBe('bn');
  });

  it('ignores a saved language this build does not ship', async () => {
    await AsyncStorage.setItem(
      'freshcart.language',
      JSON.stringify({ state: { choice: 'fr' }, version: 0 }),
    );
    await useLanguageStore.persist.rehydrate();
    expect(useLanguageStore.getState().choice).toBeNull();
  });
});
