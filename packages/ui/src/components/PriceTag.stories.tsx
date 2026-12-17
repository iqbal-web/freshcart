import { PriceTag } from './PriceTag';

import type { Meta, StoryObj } from '@storybook/react-native-web-vite';

const meta = {
  title: 'Components/PriceTag',
  component: PriceTag,
} satisfies Meta<typeof PriceTag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Regular: Story = { args: { cents: 449 } };
export const Large: Story = { args: { cents: 2399, size: 'lg' } };
export const OnSale: Story = {
  args: { cents: 199, compareAtCents: 249, accessibilityLabel: 'Now $1.99, was $2.49' },
};
export const OtherLocale: Story = { args: { cents: 123456, locale: 'de-DE' } };
