import { useState } from 'react';
import { View } from 'react-native';
import { fn } from 'storybook/test';

import { Chip } from './Chip';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/Chip',
  component: Chip,
  args: { label: 'Fruit', selected: false, onPress: fn() },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unselected: Story = {};
export const Selected: Story = { args: { selected: true } };

const CATEGORIES = ['All', 'Fruit', 'Vegetables', 'Dairy', 'Bakery'];

function CategoryFilter() {
  const [active, setActive] = useState('All');
  return (
    <View className="flex-row flex-wrap gap-2">
      {CATEGORIES.map((c) => (
        <Chip key={c} label={c} selected={c === active} onPress={() => setActive(c)} />
      ))}
    </View>
  );
}

/** Single-select filter row, as on the category screen. */
export const FilterRow: Story = { render: () => <CategoryFilter /> };
