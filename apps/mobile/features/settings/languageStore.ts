/**
 * The language the user picked on the Account tab (FC-21). Client state, so Zustand
 * (CLAUDE.md rule 2), kept on the device. `null` means "follow the device language".
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import i18n, { deviceLanguage, isLanguage, type Language } from '@/lib/i18n';

type LanguageState = {
  choice: Language | null;
  setLanguage(language: Language | null): void;
};

function apply(choice: Language | null) {
  void i18n.changeLanguage(choice ?? deviceLanguage());
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      choice: null,
      setLanguage: (language) => {
        set({ choice: language });
        apply(language);
      },
    }),
    {
      name: 'freshcart.language',
      storage: createJSONStorage(() => AsyncStorage),
      // A stored value from a later app version that this build doesn't ship is ignored.
      merge: (persisted, current) => {
        const choice = (persisted as { choice?: unknown } | undefined)?.choice;
        return { ...current, choice: isLanguage(choice) ? choice : null };
      },
      onRehydrateStorage: () => (state) => {
        if (state?.choice) apply(state.choice);
      },
    },
  ),
);
