import { render, screen } from '@testing-library/react';

import { OverviewPlaceholder } from './OverviewPlaceholder';

jest.mock('@/features/auth/actions', () => ({ signOut: jest.fn() }));

describe('OverviewPlaceholder', () => {
  it('shows the admin name as the page heading', () => {
    render(<OverviewPlaceholder email="nadia@freshcart.test" />);
    expect(screen.getByRole('heading', { level: 1, name: 'FreshCart Admin' })).toBeInTheDocument();
  });

  it('says who is signed in and offers sign out', () => {
    render(<OverviewPlaceholder email="nadia@freshcart.test" />);
    expect(screen.getByRole('main')).toHaveTextContent('Signed in as nadia@freshcart.test');
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });
});
