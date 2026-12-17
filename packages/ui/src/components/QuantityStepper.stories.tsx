import { Minus, Plus, Trash2 } from 'lucide-react-native';
import { useState, type ComponentProps } from 'react';
import { fn } from 'storybook/test';

import { QuantityStepper } from './QuantityStepper';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/QuantityStepper',
  component: QuantityStepper,
  args: {
    value: 2,
    onChange: fn(),
    icons: { increase: Plus, decrease: Minus, remove: Trash2 },
    labels: {
      increase: 'Add one more Bananas',
      decrease: 'Remove one Bananas',
      remove: 'Remove Bananas from cart',
      value: (n: number) => `${n} Bananas in cart`,
    },
  },
} satisfies Meta<typeof QuantityStepper>;

export default meta;
type Story = StoryObj<typeof meta>;

function Interactive(props: ComponentProps<typeof QuantityStepper>) {
  const [value, setValue] = useState(props.value);
  return (
    <QuantityStepper
      {...props}
      value={value}
      onChange={(n) => {
        setValue(n);
        props.onChange(n);
      }}
    />
  );
}

export const Default: Story = { render: (args) => <Interactive {...args} /> };

/** At 1 the minus button becomes a remove button. */
export const AtOne: Story = { args: { value: 1 } };

/** Plus is disabled at the stock limit. */
export const AtStockLimit: Story = { args: { value: 3, max: 3 } };

export const Compact: Story = {
  args: { compact: true },
  render: (args) => <Interactive {...args} />,
};
