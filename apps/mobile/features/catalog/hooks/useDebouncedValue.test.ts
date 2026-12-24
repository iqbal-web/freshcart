import { act, renderHook } from '@testing-library/react-native';

import { useDebouncedValue } from './useDebouncedValue';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('useDebouncedValue', () => {
  it('settles only after the value stops changing', async () => {
    const { result, rerender } = await renderHook(
      ({ v }: { v: string }) => useDebouncedValue(v, 200),
      {
        initialProps: { v: 'm' },
      },
    );
    await rerender({ v: 'mi' });
    await act(() => jest.advanceTimersByTime(150));
    await rerender({ v: 'mil' });
    await act(() => jest.advanceTimersByTime(150));
    expect(result.current).toBe('m');

    await act(() => jest.advanceTimersByTime(50));
    expect(result.current).toBe('mil');
  });
});
