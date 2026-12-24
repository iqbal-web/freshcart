import { ShoppingCart } from 'lucide-react-native';
import { View } from 'react-native';
import { fn } from 'storybook/test';

import { Button } from './Button';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/Button',
  component: Button,
  args: { label: 'Add to cart', onPress: fn() },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};

export const Variants: Story = {
  render: (args) => (
    <View className="gap-3">
      <Button {...args} label="Primary" />
      <Button {...args} label="Secondary" variant="secondary" />
      <Button {...args} label="Ghost" variant="ghost" />
      <Button {...args} label="Remove" variant="destructive" />
    </View>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <View className="gap-3">
      <Button {...args} label="Medium (44)" size="md" />
      <Button {...args} label="Large (54)" size="lg" />
    </View>
  ),
};

export const WithIcon: Story = { args: { icon: ShoppingCart } };
export const Loading: Story = { args: { label: 'Place order', loading: true, size: 'lg' } };
export const Disabled: Story = { args: { disabled: true } };
export const FullWidth: Story = { args: { fullWidth: true, size: 'lg' } };
/** Two buttons sharing a row, as on order history, with Bangla labels: they wrap, never cut off. */
export const BanglaSideBySide: Story = {
  render: (args) => (
    <View className="flex-row gap-3">
      <View className="flex-1">
        <Button {...args} label="বিস্তারিত" variant="secondary" fullWidth />
      </View>
      <View className="flex-1">
        <Button {...args} label="ফ্রি ডেলিভারির জন্য আরও যোগ করুন" fullWidth />
      </View>
    </View>
  ),
};
