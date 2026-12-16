import { fireEvent, render, screen } from '@testing-library/react-native';

import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('shows a heading, body and action', async () => {
    const onPress = jest.fn();
    await render(
      <EmptyState
        title="Your cart is empty"
        body="Add something fresh to get started."
        action={{ label: 'Browse deals', onPress }}
      />,
    );
    expect(screen.getByRole('header', { name: 'Your cart is empty' })).toBeOnTheScreen();
    expect(screen.getByText('Add something fresh to get started.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Browse deals' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders without body or action', async () => {
    await render(<EmptyState title="No orders yet" />);
    expect(screen.getByRole('header', { name: 'No orders yet' })).toBeOnTheScreen();
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });
});
