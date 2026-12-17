import { fireEvent, render, screen } from '@testing-library/react-native';

import type { CartItem } from '@freshcart/types';

import { CartScreen } from './CartScreen';

const mockNavigate = jest.fn();
let mockCart: { isPending: boolean; data: CartItem[] | undefined } = { isPending: false, data: [] };
jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: mockNavigate }) }));
jest.mock('../hooks/useCart', () => ({ useCart: () => mockCart }));

const milk: CartItem['product'] = {
  id: '00000000-0000-4000-8000-000000000001',
  categoryId: '00000000-0000-4000-8000-0000000000c1',
  name: 'Whole milk',
  slug: 'whole-milk',
  unit: '1 L',
  priceCents: 129,
  compareAtCents: null,
  imageUrl: null,
  available: 10,
};

describe('CartScreen', () => {
  it('sends an empty cart back to shopping', async () => {
    mockCart = { isPending: false, data: [] };
    await render(<CartScreen />);
    expect(screen.getByText('Your cart is empty')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Start shopping' }));
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });

  it('lists what is in the cart', async () => {
    mockCart = { isPending: false, data: [{ product: milk, qty: 2 }] };
    await render(<CartScreen />);
    expect(screen.getByText('2 items')).toBeOnTheScreen();
    expect(screen.getByText('Whole milk')).toBeOnTheScreen();
    expect(screen.getByText('2 × $1.29')).toBeOnTheScreen();
    expect(screen.getByText('$2.58')).toBeOnTheScreen();
  });
});
