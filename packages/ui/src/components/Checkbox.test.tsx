import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Checkbox } from './Checkbox';

const CheckIcon = () => <Text>✓</Text>;
const LABEL = 'I agree to the Terms and Privacy Policy';

describe('Checkbox', () => {
  it('is a checkbox announcing its state', async () => {
    const { rerender } = await render(
      <Checkbox label={LABEL} checked={false} onChange={jest.fn()} icon={CheckIcon} />,
    );
    expect(screen.getByRole('checkbox', { name: LABEL })).not.toBeChecked();
    await rerender(<Checkbox label={LABEL} checked onChange={jest.fn()} icon={CheckIcon} />);
    expect(screen.getByRole('checkbox', { name: LABEL })).toBeChecked();
  });

  it('toggles from the whole row', async () => {
    const onChange = jest.fn();
    await render(<Checkbox label={LABEL} checked={false} onChange={onChange} icon={CheckIcon} />);
    await fireEvent.press(screen.getByRole('checkbox', { name: LABEL }));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('shows an inline error', async () => {
    await render(
      <Checkbox
        label={LABEL}
        checked={false}
        onChange={jest.fn()}
        icon={CheckIcon}
        error="Accept the terms to continue"
      />,
    );
    expect(screen.getByText('Accept the terms to continue')).toBeOnTheScreen();
  });

  it('ignores presses when disabled', async () => {
    const onChange = jest.fn();
    await render(
      <Checkbox label={LABEL} checked={false} onChange={onChange} icon={CheckIcon} disabled />,
    );
    await fireEvent.press(screen.getByRole('checkbox', { name: LABEL }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
