import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { Checkbox } from './Checkbox';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/Checkbox',
  component: Checkbox,
  args: {
    label: 'I agree to the Terms and Privacy Policy',
    checked: false,
    onChange: fn(),
    icon: Check,
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unchecked: Story = {};
export const Checked: Story = { args: { checked: true } };
export const WithError: Story = { args: { error: 'Accept the terms to continue' } };
export const Disabled: Story = { args: { checked: true, disabled: true } };

function Toggle() {
  const [checked, setChecked] = useState(false);
  return (
    <Checkbox
      label="Email me deals and offers"
      checked={checked}
      onChange={setChecked}
      icon={Check}
    />
  );
}

export const Interactive: Story = { render: () => <Toggle /> };
