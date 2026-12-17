import { useState } from 'react';
import { fn } from 'storybook/test';

import { TextField } from './TextField';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/TextField',
  component: TextField,
  args: {
    label: 'Email',
    placeholder: 'you@example.com',
    keyboardType: 'email-address',
    autoCapitalize: 'none',
    onChangeText: fn(),
  },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Filled: Story = { args: { value: 'riya@example.com' } };
export const WithHint: Story = {
  args: {
    label: 'Phone',
    hint: 'Optional',
    placeholder: '+880 1711-000000',
    keyboardType: 'phone-pad',
  },
};
export const WithError: Story = {
  args: { value: 'riya@', error: 'Enter a valid email address' },
};
export const Disabled: Story = { args: { value: 'riya@example.com', disabled: true } };

function Typing() {
  const [value, setValue] = useState('');
  return <TextField label="Full name" value={value} onChangeText={setValue} autoComplete="name" />;
}

/** Type into it; the border turns brand green while focused. */
export const Interactive: Story = { render: () => <Typing /> };
