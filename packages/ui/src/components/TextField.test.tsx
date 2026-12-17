import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';

import { TextField } from './TextField';

import type { TextInputInstance } from 'react-native';

describe('TextField', () => {
  it('is named by its label and reports typing', async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Email" value="" onChangeText={onChangeText} />);
    await fireEvent.changeText(screen.getByLabelText('Email'), 'riya@example.com');
    expect(onChangeText).toHaveBeenCalledWith('riya@example.com');
  });

  it('shows the error and reads it with the field', async () => {
    await render(
      <TextField label="Email" error="Enter a valid email address" hint="We send a code" />,
    );
    expect(screen.getByText('Enter a valid email address')).toBeOnTheScreen();
    expect(screen.queryByText('We send a code')).toBeNull();
    expect(screen.getByLabelText('Email').props.accessibilityHint).toBe(
      'Enter a valid email address',
    );
  });

  it('shows the hint when there is no error', async () => {
    await render(<TextField label="Phone" hint="Optional" />);
    expect(screen.getByText('Optional')).toBeOnTheScreen();
  });

  it('can be focused through its ref (first invalid field after submit)', async () => {
    const ref = createRef<TextInputInstance>();
    await render(<TextField label="Full name" ref={ref} />);
    expect(ref.current).not.toBeNull();
    expect(typeof ref.current?.focus).toBe('function');
  });

  it('cannot be edited when disabled', async () => {
    await render(<TextField label="Email" disabled />);
    expect(screen.getByLabelText('Email')).toBeDisabled();
  });
});
