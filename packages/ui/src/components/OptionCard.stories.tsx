import { useState } from 'react';
import { View } from 'react-native';
import { fn } from 'storybook/test';

import { OptionCard } from './OptionCard';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/OptionCard',
  component: OptionCard,
  args: {
    title: 'Home',
    description: '12 Market Street, Springfield',
    selected: false,
    onPress: fn(),
  },
} satisfies Meta<typeof OptionCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unselected: Story = {};
export const Selected: Story = { args: { selected: true } };
export const Checkbox: Story = {
  args: { role: 'checkbox', title: 'Leave at the door', description: undefined, selected: true },
};
export const DisabledWithReason: Story = {
  args: { title: '10:00–11:00', description: 'Today', disabled: true, disabledReason: 'Full' },
};

const ADDRESSES = [
  { id: 'home', title: 'Home', description: '12 Market Street, Springfield' },
  { id: 'work', title: 'Work', description: '7 Mill Lane, Floor 3, Springfield' },
];

function Group() {
  const [chosen, setChosen] = useState('home');
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Delivery address" className="gap-3">
      {ADDRESSES.map((a) => (
        <OptionCard
          key={a.id}
          title={a.title}
          description={a.description}
          selected={chosen === a.id}
          onPress={() => setChosen(a.id)}
        />
      ))}
    </View>
  );
}

export const RadioGroup: Story = { render: () => <Group /> };
