import { render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, Text } from 'react-native';

import { useReducedMotion } from '../theme/useReducedMotion';
import { duration } from '../tokens';

import { ExpandIn, useJustAdded } from './ExpandIn';

function JustAdded({ id, quantity }: { id: string; quantity: number }) {
  return <Text>{useJustAdded(id, quantity) ? 'just added' : 'still'}</Text>;
}

function Probe() {
  return <Text>{useReducedMotion() ? 'reduced' : 'full'}</Text>;
}

const grows = (timing: jest.SpyInstance) =>
  timing.mock.calls.filter(([, config]) => config.duration === duration.base);

afterEach(() => jest.restoreAllMocks());

describe('useJustAdded', () => {
  it('is true only when the same product goes from 0 to more', async () => {
    const { rerender } = await render(<JustAdded id="p1" quantity={0} />);
    expect(screen.getByText('still')).toBeOnTheScreen();

    await rerender(<JustAdded id="p1" quantity={1} />);
    expect(screen.getByText('just added')).toBeOnTheScreen();

    await rerender(<JustAdded id="p1" quantity={2} />);
    expect(screen.getByText('still')).toBeOnTheScreen();
  });

  it('is false on first render and when a reused cell shows another product', async () => {
    const { rerender } = await render(<JustAdded id="p1" quantity={2} />);
    expect(screen.getByText('still')).toBeOnTheScreen();

    await rerender(<JustAdded id="p2" quantity={0} />);
    await rerender(<JustAdded id="p3" quantity={1} />);
    expect(screen.getByText('still')).toBeOnTheScreen();
  });
});

describe('ExpandIn', () => {
  it('grows in once when told to play', async () => {
    const timing = jest.spyOn(Animated, 'timing');
    const { rerender } = await render(
      <ExpandIn play>
        <Text>Stepper</Text>
      </ExpandIn>,
    );
    expect(screen.getByText('Stepper')).toBeOnTheScreen();
    expect(screen.getByTestId('expand-in-playing')).toBeOnTheScreen();
    expect(grows(timing)).toHaveLength(1);

    await rerender(
      <ExpandIn play={false}>
        <Text>Stepper</Text>
      </ExpandIn>,
    );
    expect(grows(timing)).toHaveLength(1);
  });

  it('shows its content as is when not playing', async () => {
    const timing = jest.spyOn(Animated, 'timing');
    await render(
      <ExpandIn play={false}>
        <Text>Stepper</Text>
      </ExpandIn>,
    );
    expect(screen.queryByTestId('expand-in-playing')).toBeNull();
    expect(grows(timing)).toHaveLength(0);
  });

  it('keeps still under reduce motion, from its first frame', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    // The app learns the setting once; anything mounted afterwards starts with it.
    await render(<Probe />);
    expect(await screen.findByText('reduced')).toBeOnTheScreen();

    const timing = jest.spyOn(Animated, 'timing');
    await render(
      <ExpandIn play>
        <Text>Stepper</Text>
      </ExpandIn>,
    );
    expect(grows(timing)).toHaveLength(0);
  });
});
