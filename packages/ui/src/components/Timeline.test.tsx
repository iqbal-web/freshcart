import { render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, Text } from 'react-native';

import { duration } from '../tokens';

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

  it('fills in the steps done while it is open, one after another', async () => {
    const timing = jest.spyOn(Animated, 'timing');
    const fills = () => timing.mock.calls.filter(([, c]) => c.duration === duration.screen);
    const pops = () => timing.mock.calls.filter(([, c]) => c.duration === duration.base);
    const delay = jest.spyOn(Animated, 'delay');
    const timeline = (current: number) => (
      <Timeline
        steps={STEPS}
        current={current}
        label="Order progress"
        stateLabels={STATES}
        icon={Check}
      />
    );

    const { rerender } = await render(timeline(1));
    expect(screen.queryByTestId('timeline-line-filling')).toBeNull();
    expect(fills()).toHaveLength(0);

    await rerender(timeline(3));
    // Steps 1 and 2 are newly done: their lines fill and their checks pop in, step 2 after step 1.
    expect(screen.getAllByTestId('timeline-line-filling')).toHaveLength(2);
    expect(fills()).toHaveLength(2);
    expect(pops()).toHaveLength(2);
    expect(delay.mock.calls.map(([ms]) => ms).sort((a, b) => a - b)).toEqual([
      0,
      0,
      duration.screen,
      duration.screen,
    ]);
    expect(
      screen.getByLabelText('Picking your items, done, A shopper is filling your bags'),
    ).toBeOnTheScreen();
    jest.restoreAllMocks();
  });

  it('does not fill when going back or on first render', async () => {
    const timing = jest.spyOn(Animated, 'timing');
    const fills = () => timing.mock.calls.filter(([, c]) => c.duration === duration.screen);
    const { rerender } = await renderTimeline(4, true);
    expect(fills()).toHaveLength(0);
    await rerender(
      <Timeline
        steps={STEPS}
        current={1}
        label="Order progress"
        stateLabels={STATES}
        icon={Check}
      />,
    );
    expect(fills()).toHaveLength(0);
    expect(screen.queryByTestId('timeline-line-filling')).toBeNull();
    jest.restoreAllMocks();
  });

  it('keeps still under reduce motion', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    await renderTimeline(1);
    expect(screen.getByTestId('timeline-dot-current')).toBeOnTheScreen();
  });
});
