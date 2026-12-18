import { act, render } from '@testing-library/react-native';

import { TabStack } from './TabStack';

import type { ReactNode } from 'react';

import i18n from '@/lib/i18n';

// The native stack becomes a recorder of the options each render gives it.
const mockStackOptions: unknown[] = [];
const mockScreenOptions: unknown[] = [];
jest.mock('expo-router', () => {
  const Stack = ({ screenOptions, children }: { screenOptions: unknown; children: ReactNode }) => {
    mockStackOptions.push(screenOptions);
    return children;
  };
  Stack.Screen = ({ options }: { options: unknown }) => {
    mockScreenOptions.push(options);
    return null;
  };
  return { Stack };
});

afterEach(async () => {
  await act(() => i18n.changeLanguage('en'));
});

describe('TabStack (FC-33)', () => {
  it('labels the back button of pushed screens in the app language', async () => {
    await render(<TabStack titleKey="account" />);
    expect(mockStackOptions.at(-1)).toEqual({ headerBackTitle: 'Back' });
    expect(mockScreenOptions.at(-1)).toMatchObject({ title: 'Account' });

    await act(() => i18n.changeLanguage('bn'));
    expect(mockStackOptions.at(-1)).toEqual({ headerBackTitle: 'ফিরে যান' });
  });
});
