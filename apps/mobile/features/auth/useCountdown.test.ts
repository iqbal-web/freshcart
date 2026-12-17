import { act, renderHook } from '@testing-library/react-native';

import { useCountdown } from './useCountdown';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('useCountdown', () => {
  it('counts down to zero and stays there', async () => {
    const { result } = await renderHook(() => useCountdown(30));
    expect(result.current.remaining).toBe(30);

    await act(() => jest.advanceTimersByTime(10_000));
    expect(result.current.remaining).toBe(20);

    await act(() => jest.advanceTimersByTime(25_000));
    expect(result.current.remaining).toBe(0);
  });

  it('restarts from the full time', async () => {
    const { result } = await renderHook(() => useCountdown(30));
    await act(() => jest.advanceTimersByTime(30_000));
    expect(result.current.remaining).toBe(0);

    await act(() => result.current.restart());
    expect(result.current.remaining).toBe(30);
  });
});
