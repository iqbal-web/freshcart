import { fireEvent, render, screen } from '@testing-library/react-native';

import { Chip } from './Chip';

describe('Chip', () => {
  it('announces selection state', async () => {
    const { rerender } = await render(<Chip label="Fruit" selected={false} onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Fruit' })).not.toBeSelected();
    await rerender(<Chip label="Fruit" selected onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Fruit' })).toBeSelected();
  });

  it('calls onPress', async () => {
    const onPress = jest.fn();
    await render(<Chip label="Dairy" selected={false} onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Dairy' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
