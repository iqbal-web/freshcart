import { View } from 'react-native';

import { Badge } from './Badge';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/Badge',
  component: Badge,
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Deal: Story = { args: { variant: 'deal', label: '20% off' } };
export const LowStock: Story = { args: { variant: 'lowStock', label: 'Only 3 left' } };
export const Count: Story = {
  args: { variant: 'count', count: 3, accessibilityLabel: '3 items in cart' },
};
export const CountOverflow: Story = {
  args: { variant: 'count', count: 120, accessibilityLabel: '120 items in cart' },
};

/** A count of zero renders nothing, so the cart tab shows no badge. */
export const CountZero: Story = {
  args: { variant: 'count', count: 0, accessibilityLabel: 'Cart is empty' },
};

export const All: Story = {
  args: { variant: 'deal', label: '20% off' },
  render: () => (
    <View className="flex-row items-center gap-3">
      <Badge variant="deal" label="20% off" />
      <Badge variant="lowStock" label="Only 3 left" />
      <Badge variant="count" count={3} accessibilityLabel="3 items in cart" />
      <Badge variant="count" count={120} accessibilityLabel="120 items in cart" />
    </View>
  ),
};
