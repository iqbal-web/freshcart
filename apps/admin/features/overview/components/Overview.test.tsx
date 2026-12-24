import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';

import { makeSales } from '../testing/factories';

import { Overview } from './Overview';

import { makeQueryClient } from '@/lib/queryClient';

jest.mock('@/lib/supabase/browser', () => ({ getBrowserSupabase: () => ({}) }));

beforeAll(() => {
  // jsdom has neither; the charts only need them to exist.
  global.ResizeObserver = class {
    observe = jest.fn();
    unobserve = jest.fn();
    disconnect = jest.fn();
  };
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }) as unknown as MediaQueryList;
});

const sales = makeSales(
  {
    9: { orders: 2, revenueCents: 1500, ordersYesterday: 1, revenueCentsYesterday: 700 },
    11: { orders: 1, revenueCents: 501 },
    20: { ordersYesterday: 4, revenueCentsYesterday: 8000 },
  },
  11,
);

function showOverview(data = sales) {
  return render(
    <QueryClientProvider client={makeQueryClient()}>
      <Overview initialSales={data} />
    </QueryClientProvider>,
  );
}

function stat(label: string) {
  const term = screen.getByText(label, { selector: 'dt' });
  const tile = term.parentElement;
  if (!tile) throw new Error(`No tile for ${label}`);
  return tile;
}

describe('Overview', () => {
  it('names the store day', () => {
    showOverview();
    expect(screen.getByText(/^Thursday 24 December, store time \(Dhaka\)/)).toBeInTheDocument();
  });

  it("shows today's totals beside yesterday up to this hour", () => {
    showOverview();
    expect(within(stat('Revenue today')).getByText('$20.01')).toBeInTheDocument();
    expect(
      within(stat('Revenue today')).getByText('Yesterday by this hour: $7.00'),
    ).toBeInTheDocument();
    expect(within(stat('Orders today')).getByText('3')).toBeInTheDocument();
    expect(within(stat('Orders today')).getByText('Yesterday by this hour: 1')).toBeInTheDocument();
    expect(within(stat('Average order')).getByText('$6.67')).toBeInTheDocument();
  });

  it('says there is no average before the first order', () => {
    showOverview(makeSales());
    expect(within(stat('Average order')).getByText('No orders yet')).toBeInTheDocument();
  });

  it('draws both measures as their own chart, with a legend that names the series', () => {
    showOverview();
    for (const title of ['Revenue by hour', 'Orders by hour']) {
      const figure = screen.getByRole('figure', { name: new RegExp(`^${title}`) });
      expect(within(figure).getByText('Today')).toBeInTheDocument();
      expect(within(figure).getByText('Yesterday')).toBeInTheDocument();
    }
  });

  it('has every hour as a table', () => {
    showOverview();
    fireEvent.click(screen.getByText('Show the numbers as a table'));
    const table = screen.getByRole('table', { name: /Orders and revenue by hour/ });
    expect(within(table).getAllByRole('rowheader')).toHaveLength(24);
    const nine = within(table).getByRole('rowheader', { name: '09:00–10:00' }).closest('tr');
    expect(nine).not.toBeNull();
    if (!nine) return;
    expect(
      within(nine)
        .getAllByRole('cell')
        .map((c) => c.textContent),
    ).toEqual(['2', '$15.00', '1', '$7.00']);
  });
});
