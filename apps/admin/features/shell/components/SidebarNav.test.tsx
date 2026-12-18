import { render, screen } from '@testing-library/react';

import { SidebarNav } from './SidebarNav';

let mockPath = '/';
jest.mock('next/navigation', () => ({ usePathname: () => mockPath }));

describe('SidebarNav', () => {
  it('links every section in a named navigation landmark', () => {
    render(<SidebarNav />);
    const nav = screen.getByRole('navigation', { name: 'Admin' });
    expect(nav).toBeInTheDocument();
    expect(screen.getAllByRole('link').map((l) => l.getAttribute('href'))).toEqual([
      '/',
      '/orders',
      '/inventory',
      '/products',
    ]);
  });

  it('marks the current section for screen readers', () => {
    mockPath = '/orders/123';
    render(<SidebarNav />);
    expect(screen.getByRole('link', { name: 'Orders' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Overview' })).not.toHaveAttribute('aria-current');
  });
});
