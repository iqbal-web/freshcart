import { render, screen } from '@testing-library/react-native';

import { StartPlaceholder } from './StartPlaceholder';

describe('StartPlaceholder', () => {
  it('shows the app name as a heading', async () => {
    await render(<StartPlaceholder />);
    expect(screen.getByRole('header', { name: 'FreshCart' })).toBeOnTheScreen();
  });
});
