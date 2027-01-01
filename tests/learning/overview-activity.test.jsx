import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import OverviewActivity from '@/components/overview-components/OverviewActivity';
import ConfidenceInterval from '@/components/overview-components/GeneralConfidenceInterval';

afterEach(() => vi.unstubAllGlobals());
const experiment = <OverviewActivity title="sample means" space="min-h-80">
  <input aria-label="Sample size" />
</OverviewActivity>;

it('defers the experiment, mounts once near the viewport and preserves answers on return', () => {
  let report;
  const disconnect = vi.fn();
  vi.stubGlobal('IntersectionObserver', class {
    constructor(fn) { report = fn; }
    observe() {}
    disconnect = disconnect;
  });
  const { rerender } = render(experiment);
  act(() => report([{ isIntersecting: false }]));
  expect(screen.queryByLabelText('Sample size')).toBeNull();
  act(() => report([{ isIntersecting: true }]));
  expect(disconnect).toHaveBeenCalledOnce();
  fireEvent.change(screen.getByLabelText('Sample size'), { target: { value: '16' } });
  act(() => report([{ isIntersecting: false }]));
  rerender(experiment);
  expect(screen.getByLabelText('Sample size')).toHaveValue('16');
});

it('allows keyboard activation before scrolling and works without an observer', () => {
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
  const page = render(experiment);
  fireEvent.click(screen.getByRole('button', { name: 'Load sample means' }));
  expect(screen.getByRole('group')).toHaveFocus();
  expect(screen.getByLabelText('Sample size')).toBeVisible();
  page.unmount();
  vi.stubGlobal('IntersectionObserver', undefined);
  render(experiment);
  expect(screen.getByLabelText('Sample size')).toBeVisible();
});

it('connects the worked 95% interval to all three live Chapter 5 activities', () => {
  render(<ConfidenceInterval />);
  expect(screen.getByText('47.06 to 52.94 mm')).toBeVisible();
  expect(screen.getAllByRole('link').map(link => link.getAttribute('href'))).toEqual(
    ['known', 'unknown', 'practice'].map(key => `/chapter5/confidence-intervals-${key}`),
  );
});
