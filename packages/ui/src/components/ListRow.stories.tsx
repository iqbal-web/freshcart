import { Bell, ChevronRight, MapPin } from 'lucide-react-native';
import { Switch, Text, View } from 'react-native';
import { fn } from 'storybook/test';

import { ListRow } from './ListRow';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/ListRow',
  component: ListRow,
  args: { title: 'Addresses' },
} satisfies Meta<typeof ListRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TitleOnly: Story = {};

export const Navigation: Story = {
  args: { meta: '3 saved addresses', icon: MapPin, chevron: ChevronRight, onPress: fn() },
};

export const WithTrailingContent: Story = {
  args: {
    title: 'Order updates',
    icon: Bell,
    right: <Switch value accessibilityLabel="Order updates" />,
  },
};

export const SettingsList: Story = {
  render: () => (
    <View>
      <ListRow
        title="Addresses"
        meta="3 saved addresses"
        icon={MapPin}
        chevron={ChevronRight}
        onPress={fn()}
      />
      <ListRow
        title="Notifications"
        icon={Bell}
        right={<Text className="font-sans text-body text-ink-muted">On</Text>}
      />
    </View>
  ),
};
