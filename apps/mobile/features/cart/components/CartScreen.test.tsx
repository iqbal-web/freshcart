import { fireEvent, render, screen } from '@testing-library/react-native';

import { CartScreen } from './CartScreen';

const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: mockNavigate }) }));

describe('CartScreen', () => {
  it('sends an empty cart back to shopping', async () => {
    await render(<CartScreen />);
    expect(screen.getByText('Your cart is empty')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Start shopping' }));
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });
});
