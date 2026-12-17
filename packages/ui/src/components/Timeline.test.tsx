import { render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Text } from 'react-native';

import { Timeline } from './Timeline';

const STEPS = [
  { title: 'Order placed', detail: 'We have your order' },
  { title: 'Payment confirmed', detail: 'Paid by card' },
  { title: 'Picking your items', detail: 'A shopper is filling your bags' },
  { title: 'Out for delivery', detail: 'Your rider is on the way' },
  { title: 'Delivered', detail: 'Enjoy your groceries' },
];
const Check = () => <Text>✓</Text>;
const STATES = { done: 'done', current: 'now', upcoming: 'not yet' };

const renderTimeline = (current: number, finished = false) =>
  render(
    <Timeline
      steps={STEPS}
      current={current}
      finished={finished}
      label="Order progress"
      stateLabels={STATES}
      icon={Check}
    />,
  );

describe('Timeline', () => {
  it('is a list that reads each step with its state', async () => {
    await renderTimeline(2);
    // A grouping view, so its steps stay separate elements; the role names it a list.
    expect(screen.getByLabelText('Order progress')).toHaveProp('accessibilityRole', 'list');
    expect(screen.getByLabelText('Order placed, done, We have your order')).toBeOnTheScreen();
    expect(
      screen.getByLabelText('Picking your items, now, A shopper is filling your bags'),
    ).toBeOnTheScreen();
    // Steps not reached yet say so, without their details.
    expect(screen.getByLabelText('Delivered, not yet')).toBeOnTheScreen();
    expect(screen.queryByText('Enjoy your groceries')).not.toBeOnTheScreen();
  });

  it('fills the steps and lines up to the current step', async () => {
    await renderTimeline(2);
    expect(screen.getAllByTestId('timeline-dot-done')).toHaveLength(2);
    expect(screen.getAllByTestId('timeline-dot-current')).toHaveLength(1);
    expect(screen.getAllByTestId('timeline-dot-upcoming')).toHaveLength(2);
    // One line between each pair of steps.
    expect(screen.getAllByTestId('timeline-line')).toHaveLength(4);
  });

  it('marks every step done once the last one is over', async () => {
    await renderTimeline(4, true);
    expect(screen.getAllByTestId('timeline-dot-done')).toHaveLength(5);
    expect(screen.getByLabelText('Delivered, done, Enjoy your groceries')).toBeOnTheScreen();
  });

  it('keeps still under reduce motion', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    await renderTimeline(1);
    expect(screen.getByTestId('timeline-dot-current')).toBeOnTheScreen();
  });
});
