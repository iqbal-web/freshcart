import { type ComponentType, useEffect, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';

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
 * current step pulses gently; static under reduce motion.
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

  return (
    <View accessibilityRole="list" accessibilityLabel={label}>
      {steps.map((step, i) => {
        const state = stateOf(i);
        const last = i === steps.length - 1;
        const reached = state !== 'upcoming';
        const detail = reached ? step.detail : undefined;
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
                  <Icon
                    size={iconSize.inline}
                    color={palette['on-brand']}
                    strokeWidth={iconSize.strokeWidth}
                  />
                ) : null}
              </Dot>
              {last ? null : (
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
