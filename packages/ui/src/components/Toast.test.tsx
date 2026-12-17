import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { toastDuration } from '../tokens';

import { Toast } from './Toast';

describe('Toast', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('announces the message and dismisses after the default time', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    const onDismiss = jest.fn();
    await render(<Toast message="Added to cart" onDismiss={onDismiss} />);
    expect(screen.getByText('Added to cart')).toBeOnTheScreen();
    expect(announce).toHaveBeenCalledWith('Added to cart');
    await act(() => jest.advanceTimersByTime(toastDuration.default - 1));
    expect(onDismiss).not.toHaveBeenCalled();
    await act(() => jest.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('stays longer with an action and dismisses when the action is used', async () => {
    const onUndo = jest.fn();
    const onDismiss = jest.fn();
    await render(
      <Toast
        message="Bananas removed"
        action={{ label: 'Undo', onPress: onUndo }}
        onDismiss={onDismiss}
      />,
    );
    await act(() => jest.advanceTimersByTime(toastDuration.default));
    expect(onDismiss).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
