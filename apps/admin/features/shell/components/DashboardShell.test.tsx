import { render, screen } from '@testing-library/react';

import { DashboardShell } from './DashboardShell';

jest.mock('next/navigation', () => ({ usePathname: () => '/' }));
jest.mock('@/features/auth/actions', () => ({ signOut: jest.fn() }));

describe('DashboardShell', () => {
  it('puts the page in the main landmark, with a skip link to it first', () => {
    render(
      <DashboardShell name="Nadia Rahman" email="nadia@freshcart.test">
        <h1>Orders</h1>
      </DashboardShell>,
    );
    const links = screen.getAllByRole('link');
    expect(links[0]).toHaveTextContent('Skip to content');
    expect(links[0]).toHaveAttribute('href', '#main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
    expect(screen.getByRole('main')).toContainElement(
      screen.getByRole('heading', { name: 'Orders' }),
    );
  });

  it('shows who is signed in, with Sign out', () => {
    render(
      <DashboardShell name="Nadia Rahman" email="nadia@freshcart.test">
        <p>page</p>
      </DashboardShell>,
    );
    const sidebar = screen.getByRole('complementary');
    expect(sidebar).toHaveTextContent('Nadia Rahman');
    expect(sidebar).toHaveTextContent('nadia@freshcart.test');
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });

  it('shows only the email when there is no name', () => {
    render(
      <DashboardShell name={null} email="nadia@freshcart.test">
        <p>page</p>
      </DashboardShell>,
    );
    expect(screen.getByRole('complementary')).toHaveTextContent('nadia@freshcart.test');
  });
});
