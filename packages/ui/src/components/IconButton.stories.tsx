import { Heart, Search, ShoppingCart } from 'lucide-react-native';
import { View } from 'react-native';
import { fn } from 'storybook/test';

import { IconButton } from './IconButton';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/IconButton',
  component: IconButton,
  args: { icon: Search, accessibilityLabel: 'Search products', onPress: fn() },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {};

/** Filled is meant for use over images, so these rows sit on a tinted backdrop. */
export const Variants: Story = {
  render: (args) => (
    <View className="flex-row items-center gap-4 self-start rounded-md bg-surface-soft p-3">
      <IconButton {...args} variant="plain" />
      <IconButton {...args} variant="filled" />
      <IconButton {...args} icon={ShoppingCart} accessibilityLabel="Open cart" variant="brand" />
    </View>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <View className="flex-row items-center gap-4 self-start rounded-md bg-surface-soft p-3">
      <IconButton {...args} size={36} variant="filled" />
      <IconButton {...args} size={40} variant="filled" />
      <IconButton {...args} size={44} variant="filled" />
    </View>
  ),
};

export const SelectedToggle: Story = {
  args: {
    icon: Heart,
    accessibilityLabel: 'Remove Bananas from wishlist',
    variant: 'filled',
    selected: true,
  },
};

export const Disabled: Story = { args: { disabled: true } };
