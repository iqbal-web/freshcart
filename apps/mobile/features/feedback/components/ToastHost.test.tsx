import { act, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { showToast, useToastStore } from '../toastStore';

import { ToastHost } from './ToastHost';

jest.mock('expo-router', () => ({ useSegments: () => ['(tabs)'] }));

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 34 },
};

beforeEach(() => {
  jest.useFakeTimers();
  useToastStore.setState({ queue: [] });
});
afterEach(() => jest.useRealTimers());

describe('ToastHost', () => {
  it('shows queued toasts one at a time', async () => {
    await render(
      <SafeAreaProvider initialMetrics={METRICS}>
        <ToastHost />
      </SafeAreaProvider>,
    );
    await act(() => {
      showToast({ message: 'Welcome to FreshCart, Riya' });
      showToast({ message: 'Added to cart' });
    });
    expect(screen.getByText('Welcome to FreshCart, Riya')).toBeOnTheScreen();
    expect(screen.queryByText('Added to cart')).toBeNull();

    await act(() => jest.advanceTimersByTime(2600));
    expect(screen.queryByText('Welcome to FreshCart, Riya')).toBeNull();
    expect(screen.getByText('Added to cart')).toBeOnTheScreen();
  });
});
