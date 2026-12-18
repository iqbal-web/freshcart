import { fireEvent, render, screen } from '@testing-library/react-native';

import { Switch } from './Switch';

const LABEL = 'Order updates';

describe('Switch', () => {
  it('is one switch announcing its label and state', async () => {
    const { rerender } = await render(<Switch label={LABEL} value={false} onChange={jest.fn()} />);
    expect(screen.getAllByRole('switch')).toHaveLength(1);
    expect(screen.getByRole('switch', { name: LABEL })).not.toBeChecked();

    await rerender(<Switch label={LABEL} value onChange={jest.fn()} />);
    expect(screen.getByRole('switch', { name: LABEL })).toBeChecked();
  });

  it('toggles from the whole row', async () => {
    const onChange = jest.fn();
    await render(<Switch label={LABEL} value onChange={onChange} />);
    await fireEvent.press(screen.getByRole('switch', { name: LABEL }));
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('toggles from the native switch', async () => {
    const onChange = jest.fn();
    await render(<Switch label={LABEL} value={false} onChange={onChange} />);
    await fireEvent(
      screen.getByTestId('switch-control', { includeHiddenElements: true }),
      'valueChange',
      true,
    );
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('shows the description and reads it as the hint', async () => {
    await render(
      <Switch
        label={LABEL}
        description="Pushes when your order moves"
        value
        onChange={jest.fn()}
      />,
    );
    expect(screen.getByText('Pushes when your order moves')).toBeOnTheScreen();
    expect(screen.getByRole('switch', { name: LABEL })).toHaveProp(
      'accessibilityHint',
      'Pushes when your order moves',
    );
  });

  it('ignores presses when disabled', async () => {
    const onChange = jest.fn();
    await render(<Switch label={LABEL} value={false} onChange={onChange} disabled />);
    await fireEvent.press(screen.getByRole('switch', { name: LABEL }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
