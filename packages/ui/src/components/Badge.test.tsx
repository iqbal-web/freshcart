import { render, screen } from '@testing-library/react-native';

import { Badge } from './Badge';

describe('Badge', () => {
  it('shows a cart count with a spoken label', async () => {
    await render(<Badge variant="count" count={3} accessibilityLabel="3 items in cart" />);
    expect(screen.getByLabelText('3 items in cart')).toBeOnTheScreen();
    expect(screen.getByText('3')).toBeOnTheScreen();
  });

  it('caps large counts at 99+', async () => {
    await render(<Badge variant="count" count={140} accessibilityLabel="140 items in cart" />);
    expect(screen.getByText('99+')).toBeOnTheScreen();
  });

  it('renders nothing for a zero count', async () => {
    await render(<Badge variant="count" count={0} accessibilityLabel="Cart empty" />);
    expect(screen.queryByLabelText('Cart empty')).not.toBeOnTheScreen();
  });

  it.each(['deal', 'lowStock'] as const)(
    'shows %s text so state is not colour-only',
    async (variant) => {
      await render(<Badge variant={variant} label="Only 3 left" />);
      expect(screen.getByText('Only 3 left')).toBeOnTheScreen();
    },
  );
});
