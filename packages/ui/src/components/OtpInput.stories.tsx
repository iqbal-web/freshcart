import { useState } from 'react';
import { Text, View } from 'react-native';
import { fn } from 'storybook/test';

import { OtpInput } from './OtpInput';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/OtpInput',
  component: OtpInput,
  args: { label: '6-digit code', value: '', onChange: fn(), onComplete: fn() },
} satisfies Meta<typeof OtpInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Partial: Story = { args: { value: '482' } };
export const Complete: Story = { args: { value: '482913' } };
export const WithError: Story = {
  args: { value: '', error: 'That code is not right. Try again.' },
};
export const Disabled: Story = { args: { value: '482913', disabled: true } };

function Entry() {
  const [value, setValue] = useState('');
  const [submitted, setSubmitted] = useState<string | null>(null);
  return (
    <View className="gap-4">
      <OtpInput label="6-digit code" value={value} onChange={setValue} onComplete={setSubmitted} />
      <Text className="font-sans text-caption text-ink-muted">
        {submitted ? `Submitted ${submitted}` : 'Type or paste a code, e.g. "Your code: 482 913"'}
      </Text>
    </View>
  );
}

/** Type, backspace or paste; the sixth digit submits. */
export const Interactive: Story = { render: () => <Entry /> };
