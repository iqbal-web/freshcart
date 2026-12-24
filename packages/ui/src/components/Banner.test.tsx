import { render, screen } from '@testing-library/react-native';
import { View } from 'react-native';

import { Banner } from './Banner';

const Icon = () => <View testID="icon" />;

describe('Banner', () => {
  it('announces the offline state as an alert', async () => {
    await render(<Banner variant="offline" message="You're offline" icon={Icon} />);
    expect(screen.getByRole('alert', { name: "You're offline" })).toBeOnTheScreen();
    expect(screen.getByTestId('icon')).toBeOnTheScreen();
  });

  it('reads a syncing message as plain text', async () => {
    await render(<Banner variant="syncing" message="Syncing 2 changes" />);
    expect(screen.getByLabelText('Syncing 2 changes')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
  });
});
