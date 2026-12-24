import { Check } from 'lucide-react-native';

import { Timeline } from './Timeline';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const STEPS = [
  { title: 'Order placed', detail: 'We have your order' },
  { title: 'Payment confirmed', detail: 'Paid by card' },
  { title: 'Picking your items', detail: 'A shopper is filling your bags' },
  { title: 'Out for delivery', detail: 'Your rider is on the way' },
  { title: 'Delivered', detail: 'Enjoy your groceries' },
];

const meta = {
  title: 'Components/Timeline',
  component: Timeline,
  args: {
    steps: STEPS,
    current: 2,
    label: 'Order progress',
    stateLabels: { done: 'done', current: 'now', upcoming: 'not yet' },
    icon: Check,
  },
} satisfies Meta<typeof Timeline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Placed: Story = { args: { current: 0 } };
export const Picking: Story = {};
export const OutForDelivery: Story = { args: { current: 3 } };
export const Delivered: Story = { args: { current: 4, finished: true } };
export const Bangla: Story = {
  args: {
    steps: [
      { title: 'অর্ডার দেওয়া হয়েছে', detail: 'আমরা আপনার অর্ডার পেয়েছি' },
      { title: 'পেমেন্ট নিশ্চিত', detail: 'কার্ডে পরিশোধিত' },
      { title: 'পণ্য বাছাই চলছে', detail: 'একজন শপার আপনার ব্যাগ ভরছেন' },
      { title: 'ডেলিভারির পথে' },
      { title: 'পৌঁছে গেছে' },
    ],
    label: 'অর্ডারের অগ্রগতি',
    stateLabels: { done: 'সম্পন্ন', current: 'এখন', upcoming: 'বাকি' },
  },
};
