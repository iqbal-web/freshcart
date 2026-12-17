import { render, screen } from '@testing-library/react-native';

import { PriceTag } from './PriceTag';

describe('PriceTag', () => {
  it('formats cents and uses the price as its accessible name', async () => {
    await render(<PriceTag cents={199} />);
    expect(screen.getByLabelText('$1.99')).toBeOnTheScreen();
  });

  it('shows the compare-at price and reads both prices', async () => {
    await render(
      <PriceTag cents={199} compareAtCents={249} accessibilityLabel="Now $1.99, was $2.49" />,
    );
    expect(screen.getByLabelText('Now $1.99, was $2.49')).toBeOnTheScreen();
    expect(screen.getByText('$2.49')).toBeOnTheScreen();
  });

  it('hides a compare-at price that is not higher than the price', async () => {
    await render(<PriceTag cents={249} compareAtCents={249} accessibilityLabel="Now $2.49" />);
    expect(screen.getAllByText('$2.49')).toHaveLength(1);
  });

  it('formats for the given locale', async () => {
    await render(<PriceTag cents={420} locale="bn-BD" />);
    expect(screen.getByText('৪.২০ US$')).toBeOnTheScreen();
  });
});
