import { fireEvent, render, screen } from '@testing-library/react-native';
import { type ComponentProps } from 'react';
import { View } from 'react-native';

import { ProductCard, type ProductCardData } from './ProductCard';

const Icon = () => <View />;

const bananas: ProductCardData = {
  id: 'p1',
  name: 'Bananas',
  unit: '1 kg',
  imageUrl: 'https://example.com/bananas.png',
  priceCents: 199,
  compareAtCents: null,
  stockQty: 40,
};

function setup(overrides: Partial<ComponentProps<typeof ProductCard>> = {}) {
  const props: ComponentProps<typeof ProductCard> = {
    product: bananas,
    quantity: 0,
    isFavourite: false,
    onPress: jest.fn(),
    onAdd: jest.fn(),
    onChangeQuantity: jest.fn(),
    onToggleFavourite: jest.fn(),
    icons: { favourite: Icon, add: Icon, decrease: Icon, remove: Icon },
    labels: {
      card: 'Bananas, 1 kg, $1.99',
      price: '$1.99',
      add: 'Add Bananas to cart',
      favourite: 'Add Bananas to wishlist',
      unfavourite: 'Remove Bananas from wishlist',
      deal: '20% off',
      lowStock: 'Only 3 left',
      outOfStock: 'Out of stock',
      stepper: {
        increase: 'Add one more Bananas',
        decrease: 'Remove one Bananas',
        remove: 'Remove Bananas from cart',
        value: (n) => `${n} Bananas in cart`,
      },
    },
    ...overrides,
  };
  return { props, view: render(<ProductCard {...props} />) };
}

describe('ProductCard', () => {
  it('shows name, unit and price and opens the product', async () => {
    const { props, view } = setup();
    await view;
    expect(screen.getByText('Bananas')).toBeOnTheScreen();
    expect(screen.getByText('1 kg')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Bananas, 1 kg, $1.99' }));
    expect(props.onPress).toHaveBeenCalledTimes(1);
  });

  it('adds to cart from the plus button', async () => {
    const { props, view } = setup();
    await view;
    await fireEvent.press(screen.getByRole('button', { name: 'Add Bananas to cart' }));
    expect(props.onAdd).toHaveBeenCalledTimes(1);
  });

  it('swaps the add button for a stepper capped at stock once in the cart', async () => {
    const { props, view } = setup({ quantity: 3, product: { ...bananas, stockQty: 3 } });
    await view;
    expect(screen.queryByRole('button', { name: 'Add Bananas to cart' })).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add one more Bananas' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('button', { name: 'Remove one Bananas' }));
    expect(props.onChangeQuantity).toHaveBeenCalledWith(2);
  });

  it('toggles the wishlist heart with the right label and state', async () => {
    const { props, view } = setup({ isFavourite: true });
    await view;
    const heart = screen.getByRole('button', { name: 'Remove Bananas from wishlist' });
    expect(heart).toBeSelected();
    await fireEvent.press(heart);
    expect(props.onToggleFavourite).toHaveBeenCalledTimes(1);
  });

  it('prefers the deal badge over low stock', async () => {
    const { view } = setup({ product: { ...bananas, compareAtCents: 249, stockQty: 3 } });
    await view;
    expect(screen.getByText('20% off')).toBeOnTheScreen();
    expect(screen.queryByText('Only 3 left')).not.toBeOnTheScreen();
    expect(screen.getByText('$2.49')).toBeOnTheScreen();
  });

  it('shows low stock without a deal', async () => {
    const { view } = setup({ product: { ...bananas, stockQty: 3 } });
    await view;
    expect(screen.getByText('Only 3 left')).toBeOnTheScreen();
  });

  it('replaces the add button with an out-of-stock note when sold out', async () => {
    const { view } = setup({ product: { ...bananas, stockQty: 0 } });
    await view;
    expect(screen.getByText('Out of stock')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Add Bananas to cart' })).not.toBeOnTheScreen();
  });

  it('grows the stepper out of the plus button on an add, and only then', async () => {
    const { props, view } = setup({ quantity: 0 });
    const { rerender } = await view;
    expect(screen.queryByTestId('expand-in-playing')).toBeNull();

    await rerender(<ProductCard {...props} quantity={1} />);
    expect(screen.getByTestId('expand-in-playing')).toBeOnTheScreen();
    expect(screen.getByLabelText('1 Bananas in cart')).toBeOnTheScreen();
  });

  it('shows the stepper as is when it was already in the cart or the cell is reused', async () => {
    const { props, view } = setup({ quantity: 2 });
    const { rerender } = await view;
    expect(screen.queryByTestId('expand-in-playing')).toBeNull();

    await rerender(<ProductCard {...props} quantity={0} product={{ ...bananas, id: 'p2' }} />);
    await rerender(<ProductCard {...props} quantity={1} product={{ ...bananas, id: 'p3' }} />);
    expect(screen.queryByTestId('expand-in-playing')).toBeNull();
  });
});
