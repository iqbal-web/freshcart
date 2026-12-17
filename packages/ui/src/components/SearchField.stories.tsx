import { Search, X } from 'lucide-react-native';
import { useState } from 'react';

import { SearchField } from './SearchField';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/SearchField',
  component: SearchField,
  args: {
    label: 'Search products',
    clearLabel: 'Clear search',
    placeholder: 'Milk, apples, rice…',
    icons: { search: Search, clear: X },
    value: '',
    onChangeText: () => undefined,
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return <SearchField {...args} value={value} onChangeText={setValue} />;
  },
} satisfies Meta<typeof SearchField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const WithText: Story = { args: { value: 'oat milk' } };
