import { render, screen, within } from '@testing-library/react';

import { makeAdminProduct } from '../testing/factories';

import { ProductList } from './ProductList';

const pears = makeAdminProduct({ name: 'Pears', priceCents: 249, compareAtCents: 299 });
const brie = makeAdminProduct({ name: 'Brie', isActive: false, categoryName: 'Dairy' });

describe('ProductList', () => {
  it('lists products with price, was-price, and whether the shop shows them', () => {
    render(<ProductList products={[brie, pears]} savedId={null} />);
    const pearsRow = screen.getByRole('rowheader', { name: /Pears/ }).closest('tr');
    expect(pearsRow).not.toBeNull();
    if (!pearsRow) return;
    expect(within(pearsRow).getByText('$2.49')).toBeInTheDocument();
    expect(within(pearsRow).getByText('$2.99')).toBeInTheDocument();
    expect(within(pearsRow).getByText('Shown')).toBeInTheDocument();
    expect(screen.getByText('Hidden')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Edit Brie' })).toHaveAttribute(
      'href',
      `/products/${brie.id}`,
    );
    expect(screen.getByRole('link', { name: 'Add product' })).toHaveAttribute(
      'href',
      '/products/new',
    );
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('confirms the product just saved', () => {
    render(<ProductList products={[brie, pears]} savedId={pears.id} />);
    expect(screen.getByRole('status')).toHaveTextContent('Pears saved.');
  });
});
