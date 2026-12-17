import { StepIndicator } from './StepIndicator';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const STEPS = ['Address', 'Delivery', 'Payment'];

const meta = {
  title: 'Components/StepIndicator',
  component: StepIndicator,
  args: {
    steps: STEPS,
    current: 0,
    label: 'Checkout progress',
    valueText: 'Step 1 of 3, Address',
  },
} satisfies Meta<typeof StepIndicator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FirstStep: Story = {};
export const SecondStep: Story = { args: { current: 1, valueText: 'Step 2 of 3, Delivery' } };
export const LastStep: Story = { args: { current: 2, valueText: 'Step 3 of 3, Payment' } };
export const Bangla: Story = {
  args: {
    steps: ['ঠিকানা', 'ডেলিভারি', 'পেমেন্ট'],
    current: 1,
    label: 'চেকআউটের অগ্রগতি',
    valueText: 'ধাপ ২/৩, ডেলিভারি',
  },
};
