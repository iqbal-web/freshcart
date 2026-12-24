import { useState } from 'react';
import { fn } from 'storybook/test';

import { Switch } from './Switch';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/Switch',
  component: Switch,
  args: {
    label: 'Order updates',
    value: true,
    onChange: fn(),
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const On: Story = {};
export const Off: Story = { args: { value: false } };
export const WithDescription: Story = {
  args: { description: 'A push each time your order moves on' },
};
export const Disabled: Story = { args: { disabled: true } };

function Toggle() {
  const [value, setValue] = useState(false);
  return <Switch label="Order updates" value={value} onChange={setValue} />;
}

export const Interactive: Story = { render: () => <Toggle /> };
