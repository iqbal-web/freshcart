import { payWithSheet } from './payment';

const sheet = (present: object = {}, init: object = {}) => ({
  initPaymentSheet: jest.fn(() => Promise.resolve(init)),
  presentPaymentSheet: jest.fn(() => Promise.resolve(present)),
});
const failure = (code: string) => ({ error: { code, message: code, localizedMessage: code } });

describe('payWithSheet (FC-26)', () => {
  it('opens the sheet for the order and reports it paid', async () => {
    const stripe = sheet();
    await expect(payWithSheet(stripe as never, 'pi_1_secret_x', 'app://back')).resolves.toBe(
      'paid',
    );
    expect(stripe.initPaymentSheet).toHaveBeenCalledWith({
      merchantDisplayName: 'FreshCart',
      paymentIntentClientSecret: 'pi_1_secret_x',
      returnURL: 'app://back',
    });
  });

  it('tells a closed sheet from a failed payment', async () => {
    await expect(payWithSheet(sheet(failure('Canceled')) as never, 's', 'u')).resolves.toBe(
      'closed',
    );
    await expect(payWithSheet(sheet(failure('Failed')) as never, 's', 'u')).resolves.toBe('failed');
  });

  it('does not open a sheet that could not be set up', async () => {
    const stripe = sheet({}, failure('Failed'));
    await expect(payWithSheet(stripe as never, 's', 'u')).resolves.toBe('failed');
    expect(stripe.presentPaymentSheet).not.toHaveBeenCalled();
  });
});
