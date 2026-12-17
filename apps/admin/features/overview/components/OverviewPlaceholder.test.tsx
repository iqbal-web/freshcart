import { render, screen } from '@testing-library/react';

import { OverviewPlaceholder } from './OverviewPlaceholder';

describe('OverviewPlaceholder', () => {
  it('shows the admin name as the page heading', () => {
    render(<OverviewPlaceholder />);
    expect(screen.getByRole('heading', { level: 1, name: 'FreshCart Admin' })).toBeInTheDocument();
  });

  it('renders inside a main landmark', () => {
    render(<OverviewPlaceholder />);
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
