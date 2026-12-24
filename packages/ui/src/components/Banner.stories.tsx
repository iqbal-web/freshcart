import { CloudOff, RefreshCw } from 'lucide-react-native';

import { Banner } from './Banner';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/Banner',
  component: Banner,
  args: {
    variant: 'offline',
    message: "You're offline. Showing saved data. 2 cart changes will sync when you're back.",
  },
} satisfies Meta<typeof Banner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Offline: Story = { args: { icon: CloudOff } };
export const Syncing: Story = {
  args: { variant: 'syncing', message: 'Syncing 2 cart changes…', icon: RefreshCw },
};
export const Info: Story = {
  args: { variant: 'info', message: 'Prices are updated every morning.' },
};
