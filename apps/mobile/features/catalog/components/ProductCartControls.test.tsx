import { fireEvent, render, screen } from '@testing-library/react-native';

import type { Product } from '@freshcart/types';

import { ProductCartControls } from './ProductCartControls';

const avocado: Product = {
  id: '00000000-0000-4000-8000-000000000001',
  categoryId: '00000000-0000-4000-8000-0000000000c1',
  name: 'Avocado',
  slug: 'avocado',
  unit: 'each',
  priceCents: 149,
  compareAtCents: null,
  imageUrl: null,
  available: 3,
};

const handlers = () => ({ onAdd: jest.fn(), onChangeQuantity: jest.fn(), onViewCart: jest.fn() });

describe('ProductCartControls', () => {
  it('offers Add to cart with the price', async () => {
    const h = handlers();
    await render(<ProductCartControls product={avocado} quantity={0} {...h} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Add to cart · $1.49' }));
    expect(h.onAdd).toHaveBeenCalled();
  });

  it('shows a stepper capped at the stock left, and View cart, once in the cart', async () => {
    const h = handlers();
    await render(<ProductCartControls product={avocado} quantity={3} {...h} />);
    expect(screen.getByRole('button', { name: 'Add one more Avocado' })).toBeDisabled();

    await fireEvent.press(screen.getByRole('button', { name: 'Remove one Avocado' }));
    expect(h.onChangeQuantity).toHaveBeenCalledWith(2);
    await fireEvent.press(screen.getByRole('button', { name: 'View cart' }));
    expect(h.onViewCart).toHaveBeenCalled();
  });

  it('cannot add a product that is out of stock', async () => {
    const h = handlers();
    await render(
      <ProductCartControls product={{ ...avocado, available: 0 }} quantity={0} {...h} />,
    );
    expect(screen.getByRole('button', { name: 'Out of stock' })).toBeDisabled();
  });

  it('grows the stepper in after Add to cart, but not when it opens already in the cart', async () => {
    const h = handlers();
    const { rerender } = await render(
      <ProductCartControls product={avocado} quantity={0} {...h} />,
    );
    await rerender(<ProductCartControls product={avocado} quantity={1} {...h} />);
    expect(screen.getByTestId('expand-in-playing')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'View cart' })).toBeOnTheScreen();
  });

  it('shows the stepper as is when the screen opens with the product in the cart', async () => {
    await render(<ProductCartControls product={avocado} quantity={2} {...handlers()} />);
    expect(screen.queryByTestId('expand-in-playing')).toBeNull();
  });
});
