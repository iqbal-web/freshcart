import { type ComponentType, useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { useReducedMotion } from '../theme/useReducedMotion';
import { useThemeColors } from '../theme/useThemeColors';
import { duration, iconSize } from '../tokens';

import { type IconProps } from './Button';

export type TimelineStep = {
  /** Already translated, e.g. "Picking your items". */
  title: string;
  /** A line under the title, e.g. "A shopper is filling your bags", shown once reached. */
  detail?: string | undefined;
};

/** How a step's state is read out, translated, e.g. { done: 'done', current: 'now', … }. */
export type TimelineStateLabels = { done: string; current: string; upcoming: string };

type Props = {
  steps: readonly TimelineStep[];
  /** Index of the step the order is at; the steps before it are done. */
  current: number;
  /** The last step is reached and over (e.g. delivered): every step is done. */
  finished?: boolean;
  /** What the list is, e.g. "Order progress". */
  label: string;
  stateLabels: TimelineStateLabels;
  /** Check mark for done steps, e.g. Lucide `Check`. */
  icon: ComponentType<IconProps>;
};

type State = keyof TimelineStateLabels;

/**
 * Order tracking timeline (docs/05 Timeline): one row per step, a filled circle with a check for
 * each step done, a ring for the current one and the line between them filled up to it. The
 * current step pulses gently. When the order moves on while the screen is open, each newly done
 * step's check pops in and the line below it fills downward, one step after another (FC-43).
 * All of it is static under reduce motion, and on first render.
 *
 * Screen readers hear a list, one element per step with its state, e.g. "Picking your items,
 * now, A shopper is filling your bags". Details of steps not yet reached are left out.
 */
export function Timeline({
  steps,
  current,
  finished = false,
  label,
  stateLabels,
  icon: Icon,
}: Props) {
  const palette = useThemeColors();
  const stateOf = (i: number): State =>
    finished || i < current ? 'done' : i === current ? 'current' : 'upcoming';

  // The steps done since the last render, to fill in; none on first render or going back.
  const doneCount = finished ? steps.length : current;
  const [seenDone, setSeenDone] = useState(doneCount);
  const [fillFrom, setFillFrom] = useState<number | null>(null);
  if (seenDone !== doneCount) {
    setSeenDone(doneCount);
    setFillFrom(doneCount > seenDone ? seenDone : null);
  }
  const fillOrder = (i: number): number | null =>
    fillFrom !== null && i >= fillFrom && i < doneCount ? i - fillFrom : null;

  return (
    <View accessibilityRole="list" accessibilityLabel={label}>
      {steps.map((step, i) => {
        const state = stateOf(i);
        const last = i === steps.length - 1;
        const reached = state !== 'upcoming';
        const detail = reached ? step.detail : undefined;
        const order = fillOrder(i);
        return (
          <View
            key={step.title}
            accessible
            accessibilityLabel={[step.title, stateLabels[state], detail].filter(Boolean).join(', ')}
            className="flex-row gap-3"
          >
            <View className="items-center">
              <Dot state={state}>
                {state === 'done' ? (
                  <PopIn order={order}>
                    <Icon
                      size={iconSize.inline}
                      color={palette['on-brand']}
                      strokeWidth={iconSize.strokeWidth}
                    />
                  </PopIn>
                ) : null}
              </Dot>
              {last ? null : state === 'done' && order !== null ? (
                <FillLine order={order} color={palette.brand} />
              ) : (
                <View
                  testID="timeline-line"
                  className={`w-timeline-line flex-1 ${state === 'done' ? 'bg-brand' : 'bg-line'}`}
                />
              )}
            </View>
            <View className={`flex-1 gap-1 ${last ? '' : 'pb-5'}`}>
              <Text className={`font-sans text-label ${reached ? 'text-ink' : 'text-ink-muted'}`}>
                {step.title}
              </Text>
              {detail ? (
                <Text className="font-sans text-caption text-ink-muted">{detail}</Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const DOT: Record<State, string> = {
  done: 'border-brand bg-brand',
  current: 'border-brand bg-surface',
  upcoming: 'border-line bg-surface',
};

/** The step's circle. The current one carries a dot that pulses unless motion is reduced. */
function Dot({ state, children }: { state: State; children: React.ReactNode }) {
  return (
    <View
      testID={`timeline-dot-${state}`}
      className={`h-timeline-dot w-timeline-dot items-center justify-center rounded-full border-2 ${DOT[state]}`}
    >
      {state === 'current' ? <Pulse /> : children}
    </View>
  );
}

function Pulse() {
  const isReducedMotion = useReducedMotion();
  const palette = useThemeColors();
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (isReducedMotion) {
      opacity.setValue(1);
      return;
    }
    const step = (toValue: number) =>
      Animated.timing(opacity, {
        toValue,
        duration: duration.screen * 2,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      });
    const pulse = Animated.loop(Animated.sequence([step(0.35), step(1)]));
    pulse.start();
    return () => pulse.stop();
  }, [isReducedMotion, opacity]);

  return (
    <View className="h-3 w-3 overflow-hidden rounded-full">
      <Animated.View style={{ flex: 1, opacity, backgroundColor: palette.brand }} />
    </View>
  );
}

/** Each newly done step starts after the one before it has filled. */
const stepDelay = (order: number) => order * duration.screen;

/** A check pops in with a small overshoot; a line fills easing out (docs/05 §5: enter). */
type StepTiming = { duration: number; easing: (t: number) => number };
const POP: StepTiming = { duration: duration.base, easing: Easing.out(Easing.back(2)) };
const FILL: StepTiming = { duration: duration.screen, easing: Easing.out(Easing.cubic) };

/**
 * A value that runs from 0 to 1 once, from mount, when the step's turn comes. Under reduce
 * motion, or with no turn (`order` null), it is 1 at once.
 */
function usePlayOnce(order: number | null, timing: StepTiming): Animated.Value {
  const isReducedMotion = useReducedMotion();
  const [turn] = useState(order);
  const [value] = useState(() => new Animated.Value(turn === null ? 1 : 0));
  useEffect(() => {
    if (turn === null || isReducedMotion) {
      value.setValue(1);
      return;
    }
    const animation = Animated.sequence([
      Animated.delay(stepDelay(turn)),
      Animated.timing(value, { toValue: 1, ...timing, useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [turn, isReducedMotion, value, timing]);
  return value;
}

/** The check of a newly done step: scales and fades in. */
function PopIn({ order, children }: { order: number | null; children: React.ReactNode }) {
  const progress = usePlayOnce(order, POP);
  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  return (
    <Animated.View style={{ opacity: progress, transform: [{ scale }] }}>{children}</Animated.View>
  );
}

/** The line below a newly done step: brand fills the grey line from the top down. */
function FillLine({ order, color }: { order: number; color: string }) {
  const progress = usePlayOnce(order, FILL);
  return (
    <View testID="timeline-line-filling" className="w-timeline-line flex-1 overflow-hidden bg-line">
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: color, transform: [{ scaleY: progress }], transformOrigin: 'top' },
        ]}
      />
    </View>
  );
}
