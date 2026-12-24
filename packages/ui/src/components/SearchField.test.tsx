import { fireEvent, render, screen } from '@testing-library/react-native';
import { View } from 'react-native';

import { SearchField } from './SearchField';

const Icon = () => <View />;
const ICONS = { search: Icon, clear: Icon };

describe('SearchField', () => {
  it('is a named search box that reports typing', async () => {
    const onChangeText = jest.fn();
    await render(
      <SearchField
        label="Search products"
        clearLabel="Clear search"
        icons={ICONS}
        value=""
        onChangeText={onChangeText}
      />,
    );
    await fireEvent.changeText(screen.getByRole('search', { name: 'Search products' }), 'milk');
    expect(onChangeText).toHaveBeenCalledWith('milk');
  });

  it('offers a clear button only when there is text', async () => {
    const onChangeText = jest.fn();
    const { rerender } = await render(
      <SearchField
        label="Search products"
        clearLabel="Clear search"
        icons={ICONS}
        value=""
        onChangeText={onChangeText}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeOnTheScreen();

    await rerender(
      <SearchField
        label="Search products"
        clearLabel="Clear search"
        icons={ICONS}
        value="milk"
        onChangeText={onChangeText}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Clear search' }));
    expect(onChangeText).toHaveBeenCalledWith('');
  });
});
