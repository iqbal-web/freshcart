import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from './Button';
import { ExpandIn } from './ExpandIn';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

/** Remounts the child on each press, so the grow-in can be watched again. */
function Replay({ from }: { from: 'right' | 'center' }) {
  const [round, setRound] = useState(0);
  return (
    <View className="gap-4 items-start">
      <Button label="Play again" onPress={() => setRound((r) => r + 1)} />
      <ExpandIn key={round} play={round > 0} from={from}>
        <View className="rounded-full bg-brand px-4 py-2">
          <Text className="text-on-brand font-semibold">− 1 +</Text>
        </View>
      </ExpandIn>
    </View>
  );
}

const meta = {
  title: 'Motion/ExpandIn',
  component: ExpandIn,
  args: { play: true, from: 'right', children: null },
  render: (args) => <Replay from={args.from ?? 'right'} />,
} satisfies Meta<typeof ExpandIn>;

export default meta;
type Story = StoryObj<typeof meta>;

/** ProductCard: the stepper grows out of the plus button. */
export const FromTheRight: Story = {};
/** Product detail: the stepper and View cart row grows from its middle. */
export const FromTheCenter: Story = { args: { from: 'center' } };
