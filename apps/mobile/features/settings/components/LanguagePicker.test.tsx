import { fireEvent, render, screen } from '@testing-library/react-native';

import { useLanguageStore } from '../languageStore';

import { LanguagePicker } from './LanguagePicker';

afterEach(() => useLanguageStore.getState().setLanguage(null));

describe('LanguagePicker', () => {
  it('offers each language in its own script, with the current one selected', async () => {
    await render(<LanguagePicker />);
    expect(screen.getByText('Language')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'English' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'বাংলা' })).not.toBeSelected();
  });

  it('switches the whole app to Bangla', async () => {
    await render(<LanguagePicker />);
    await fireEvent.press(screen.getByRole('button', { name: 'বাংলা' }));
    expect(await screen.findByText('ভাষা')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'বাংলা' })).toBeSelected();
    expect(useLanguageStore.getState().choice).toBe('bn');
  });
});
