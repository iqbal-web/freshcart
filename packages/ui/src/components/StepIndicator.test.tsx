import { render, screen } from '@testing-library/react-native';

import { StepIndicator } from './StepIndicator';

const STEPS = ['Address', 'Delivery', 'Payment'];

describe('StepIndicator', () => {
  it('is one progress bar announcing the current step', async () => {
    await render(
      <StepIndicator
        steps={STEPS}
        current={1}
        label="Checkout progress"
        valueText="Step 2 of 3, Delivery"
      />,
    );
    const bar = screen.getByRole('progressbar', { name: 'Checkout progress' });
    expect(bar).toHaveAccessibilityValue({ text: 'Step 2 of 3, Delivery' });
  });

  it('shows every step name', async () => {
    await render(
      <StepIndicator steps={STEPS} current={0} label="Checkout progress" valueText="Step 1 of 3" />,
    );
    for (const name of STEPS) expect(screen.getByText(name)).toBeOnTheScreen();
  });

  it('lets a long step name wrap instead of cutting it off', async () => {
    await render(
      <StepIndicator
        steps={['ঠিকানা', 'ডেলিভারির সময়', 'পেমেন্ট']}
        current={0}
        label="Checkout progress"
        valueText="Step 1 of 3"
      />,
    );
    expect(screen.getByText('ডেলিভারির সময়')).not.toHaveProp('numberOfLines');
  });
});
