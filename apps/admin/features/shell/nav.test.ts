import { isCurrent } from './nav';

describe('isCurrent', () => {
  it('marks Overview only on the home page', () => {
    expect(isCurrent('/', '/')).toBe(true);
    expect(isCurrent('/', '/orders')).toBe(false);
  });

  it('marks a section on its pages and below', () => {
    expect(isCurrent('/orders', '/orders')).toBe(true);
    expect(isCurrent('/orders', '/orders/123')).toBe(true);
  });

  it('does not match a section that only shares a prefix', () => {
    expect(isCurrent('/products', '/products-archive')).toBe(false);
  });
});
