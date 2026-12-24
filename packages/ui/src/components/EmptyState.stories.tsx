import { SearchX, ShoppingBasket } from 'lucide-react-native';
import { fn } from 'storybook/test';

import { EmptyState } from './EmptyState';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/EmptyState',
  component: EmptyState,
  args: { title: 'Your cart is empty' },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TitleOnly: Story = {};

export const EmptyCart: Story = {
  args: {
    icon: ShoppingBasket,
    body: 'Add a few things and they will show up here.',
    action: { label: 'Start shopping', onPress: fn() },
  },
};

export const NoResults: Story = {
  args: {
    title: 'No results for “kale chips”',
    body: 'Check the spelling or try a broader search.',
    icon: SearchX,
  },
};
