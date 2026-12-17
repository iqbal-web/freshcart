import { useState } from 'react';
import { View } from 'react-native';
import { fn } from 'storybook/test';

import { Button } from './Button';
import { Toast } from './Toast';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/Toast',
  component: Toast,
  args: { message: 'Added to cart', onDismiss: fn() },
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Message: Story = {};

/** An action extends the display time to 4 s. */
export const WithAction: Story = {
  args: { message: 'Bananas removed', action: { label: 'Undo', onPress: fn() } },
};

function Trigger() {
  const [message, setMessage] = useState<string | null>(null);
  return (
    <View className="gap-4">
      <Button
        label="Remove Bananas"
        variant="secondary"
        onPress={() => setMessage('Bananas removed')}
      />
      {message === null ? null : (
        <Toast
          message={message}
          action={{ label: 'Undo', onPress: () => setMessage('Bananas restored') }}
          onDismiss={() => setMessage(null)}
        />
      )}
    </View>
  );
}

/** Shows the toast, then hides it after its display time. */
export const Live: Story = { render: () => <Trigger /> };
