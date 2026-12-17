import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { OtpInput, sanitizeOtp } from './OtpInput';

function Controlled({
  onComplete,
  error,
}: {
  onComplete?: (code: string) => void;
  error?: string;
}) {
  const [value, setValue] = useState('');
  return (
    <OtpInput
      label="6-digit code"
      value={value}
      onChange={setValue}
      onComplete={onComplete}
      error={error}
    />
  );
}

const field = () => screen.getByLabelText('6-digit code');

describe('sanitizeOtp', () => {
  it('keeps the first six digits of anything pasted', () => {
    expect(sanitizeOtp('Your code: 123 456')).toBe('123456');
    expect(sanitizeOtp('12-34-56-78')).toBe('123456');
    expect(sanitizeOtp('abc')).toBe('');
  });
});

describe('OtpInput', () => {
  it('shows each typed digit in its own box', async () => {
    await render(<Controlled />);
    await fireEvent.changeText(field(), '12');
    // The boxes are visual only (hidden from screen readers, which read the field instead).
    expect(screen.getByText('1', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByText('2', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByText('1')).toBeNull();
  });

  it('ignores letters and symbols', async () => {
    await render(<Controlled />);
    await fireEvent.changeText(field(), '1a');
    expect(field().props.value).toBe('1');
  });

  it('auto-submits once on the sixth digit', async () => {
    const onComplete = jest.fn();
    await render(<Controlled onComplete={onComplete} />);
    await fireEvent.changeText(field(), '12345');
    expect(onComplete).not.toHaveBeenCalled();
    await fireEvent.changeText(field(), '123456');
    expect(onComplete).toHaveBeenCalledWith('123456');
    // Typing more into a full field does not submit again.
    await fireEvent.changeText(field(), '1234567');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('fills every box from a paste and submits', async () => {
    const onComplete = jest.fn();
    await render(<Controlled onComplete={onComplete} />);
    await fireEvent.changeText(field(), 'Your FreshCart code is 482 913');
    expect(field().props.value).toBe('482913');
    expect(onComplete).toHaveBeenCalledWith('482913');
  });

  it('backspace removes the last digit', async () => {
    await render(<Controlled />);
    await fireEvent.changeText(field(), '123');
    await fireEvent.changeText(field(), '12');
    expect(field().props.value).toBe('12');
    expect(screen.queryByText('3', { includeHiddenElements: true })).toBeNull();
  });

  it('offers the one-time code from the keyboard', async () => {
    await render(<Controlled />);
    expect(field().props.textContentType).toBe('oneTimeCode');
    expect(field().props.autoComplete).toBe('one-time-code');
  });

  it('shows an error and reads it with the field', async () => {
    await render(<Controlled error="That code is not right. Try again." />);
    expect(screen.getByText('That code is not right. Try again.')).toBeOnTheScreen();
    expect(field().props.accessibilityHint).toBe('That code is not right. Try again.');
  });
});
