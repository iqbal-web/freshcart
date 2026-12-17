import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, View } from 'react-native';

import { MAX_LINE_QTY, QuantityStepper } from './QuantityStepper';

const Icon = () => <View />;
const icons = { increase: Icon, decrease: Icon, remove: Icon };
const labels = {
  increase: 'Add one more Bananas',
  decrease: 'Remove one Bananas',
  remove: 'Remove Bananas from cart',
  value: (n: number) => `${n} Bananas in cart`,
};

describe('QuantityStepper', () => {
  it('increments and announces the new value', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    const onChange = jest.fn();
    await render(<QuantityStepper value={2} onChange={onChange} icons={icons} labels={labels} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Add one more Bananas' }));
    expect(onChange).toHaveBeenCalledWith(3);
    expect(announce).toHaveBeenCalledWith('3 Bananas in cart');
  });

  it('decrements above 1', async () => {
    const onChange = jest.fn();
    await render(<QuantityStepper value={2} onChange={onChange} icons={icons} labels={labels} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Remove one Bananas' }));
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it('turns minus into remove at 1', async () => {
    const onChange = jest.fn();
    await render(<QuantityStepper value={1} onChange={onChange} icons={icons} labels={labels} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Remove Bananas from cart' }));
    expect(onChange).toHaveBeenCalledWith(0);
  });

  it('disables plus at the stock limit', async () => {
    const onChange = jest.fn();
    await render(
      <QuantityStepper value={3} max={3} onChange={onChange} icons={icons} labels={labels} />,
    );
    const plus = screen.getByRole('button', { name: 'Add one more Bananas' });
    expect(plus).toBeDisabled();
    await fireEvent.press(plus);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('never allows more than the line cap', async () => {
    await render(
      <QuantityStepper
        value={MAX_LINE_QTY}
        max={500}
        onChange={jest.fn()}
        icons={icons}
        labels={labels}
      />,
    );
    expect(screen.getByRole('button', { name: 'Add one more Bananas' })).toBeDisabled();
  });

  it('exposes the current value to screen readers', async () => {
    await render(<QuantityStepper value={4} onChange={jest.fn()} icons={icons} labels={labels} />);
    expect(screen.getByLabelText('4 Bananas in cart')).toBeOnTheScreen();
  });
});
