import { View } from 'react-native';

import { Skeleton } from './Skeleton';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/Skeleton',
  component: Skeleton,
  args: { className: 'aspect-video w-full' },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Rect: Story = {};
export const Circle: Story = { args: { shape: 'circle', className: 'h-10 w-10' } };
export const TextLine: Story = { args: { shape: 'text', className: 'w-3/4' } };

/** Placeholder for a list row while orders load. */
export const RowPlaceholder: Story = {
  render: () => (
    <View className="flex-row items-center gap-3">
      <Skeleton shape="circle" className="h-10 w-10" />
      <View className="flex-1 gap-2">
        <Skeleton shape="text" className="w-3/4" />
        <Skeleton shape="text" className="w-1/2" />
      </View>
    </View>
  ),
};
