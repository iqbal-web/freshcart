import { render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { colors } from '../tokens';

import { Skeleton } from './Skeleton';

describe('Skeleton', () => {
  it('is hidden from screen readers', async () => {
    await render(<Skeleton className="h-24" />);
    expect(screen.queryByTestId('skeleton')).not.toBeOnTheScreen();
    expect(screen.getByTestId('skeleton', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('fills with the soft surface colour via style, not classes', async () => {
    // NativeWind ignores className on Animated.View, so the fill colour must be a style.
    await render(<Skeleton />);
    expect(screen.getByTestId('skeleton-fill', { includeHiddenElements: true })).toHaveStyle({
      backgroundColor: colors.light['surface-soft'],
    });
  });

  it('stays fully opaque when the user reduces motion', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    await render(<Skeleton shape="circle" />);
    expect(screen.getByTestId('skeleton-fill', { includeHiddenElements: true })).toHaveStyle({
      opacity: 1,
    });
  });
});
