import { fireEvent, render, screen } from '@testing-library/react-native';

import { OptionCard } from './OptionCard';

describe('OptionCard', () => {
  it('is a radio announcing its title, description and state', async () => {
    const { rerender } = await render(
      <OptionCard
        title="Home"
        description="12 Market Street, Springfield"
        selected={false}
        onPress={jest.fn()}
      />,
    );
    const name = 'Home, 12 Market Street, Springfield';
    expect(screen.getByRole('radio', { name })).not.toBeChecked();
    await rerender(
      <OptionCard
        title="Home"
        description="12 Market Street, Springfield"
        selected
        onPress={jest.fn()}
      />,
    );
    expect(screen.getByRole('radio', { name })).toBeChecked();
  });

  it('can be a checkbox', async () => {
    await render(<OptionCard title="Leave at door" selected role="checkbox" onPress={jest.fn()} />);
    expect(screen.getByRole('checkbox', { name: 'Leave at door' })).toBeChecked();
  });

  it('chooses from the whole card', async () => {
    const onPress = jest.fn();
    await render(<OptionCard title="Work" selected={false} onPress={onPress} />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Work' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows and announces why it is disabled, and ignores presses', async () => {
    const onPress = jest.fn();
    await render(
      <OptionCard
        title="10:00–11:00"
        selected={false}
        onPress={onPress}
        disabled
        disabledReason="Full"
      />,
    );
    const card = screen.getByRole('radio', { name: '10:00–11:00, Full' });
    expect(card).toBeDisabled();
    expect(screen.getByText('Full')).toBeOnTheScreen();
    await fireEvent.press(card);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('keeps the reason hidden while enabled', async () => {
    await render(
      <OptionCard title="10:00–11:00" selected={false} onPress={jest.fn()} disabledReason="Full" />,
    );
    expect(screen.queryByText('Full')).not.toBeOnTheScreen();
  });
});
