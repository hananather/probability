import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import jStat from 'jstat';
import Histogram from '@/components/04-descriptive-statistics-sampling/4-4-exploratory-data-analysis/4-4-3-HistogramInteractiveJourney';

const setBins = value => fireEvent.change(screen.getByRole('slider', { name: /Number of bins/ }), { target: { value } });
const nextStage = () => fireEvent.click(screen.getByRole('button', { name: 'Next Stage' }));
const bars = (selector = '.bar') => Array.from(screen.getByRole('img').querySelectorAll(selector));
const attribute = (bar, name) => Number(bar.getAttribute(name));
const counts = label => Array.from(screen.getByRole('table', { name: label }).tBodies[0].rows, row => Number(row.cells[1].textContent));

afterEach(() => vi.unstubAllGlobals());

it('keeps boundary values exactly once and the same data across every allowed bin count', () => {
  // Twenty repeats of 0–4, replacing the last 4 with the upper endpoint 5.
  let i = 0;
  const sample = vi.spyOn(jStat.normal, 'sample').mockImplementation(() => i === 99 ? 5 : i++ % 5);
  render(<Histogram />);
  fireEvent.click(screen.getByText('View bin counts and intervals'));
  setBins(5);
  expect(counts(/^Selected/)).toEqual([20, 20, 20, 20, 20]);
  expect(bars()[4].querySelector('title')).toHaveTextContent('[4.000, 5.000] · Count: 20');
  for (let k = 5; k <= 50; k++) {
    setBins(k);
    const current = bars();
    expect(current).toHaveLength(k);
    expect(counts(/^Selected/).reduce((sum, n) => sum + n, 0)).toBe(100);
    current.forEach(bar => expect(attribute(bar, 'width')).toBeCloseTo(attribute(current[0], 'width')));
  }
  nextStage();
  expect(screen.getByText(/Which features persist/)).toHaveFocus();
  expect(sample).toHaveBeenCalledTimes(100);
});

it('uses a common density scale for both widths and rounds the reference count up on a new sample', () => {
  // Half the observations are at each endpoint, so narrower occupied bins have higher density.
  let i = 0;
  const sample = vi.spyOn(jStat.normal, 'sample').mockImplementation(() => i++ % 2);
  render(<Histogram />);
  setBins(5);
  nextStage();
  nextStage();
  fireEvent.click(screen.getByRole('button', { name: 'Show reference bins' }));
  expect(bars('.reference-bar')).toHaveLength(10);
  const selected = bars()[0];
  const reference = bars('.reference-bar')[0];
  expect(attribute(reference, 'height')).toBeCloseTo(2 * attribute(selected, 'height'));
  expect(attribute(reference, 'width')).toBeCloseTo(attribute(selected, 'width') / 2);
  expect(attribute(reference, 'y')).toBeGreaterThanOrEqual(0);
  expect(reference).toHaveAttribute('stroke');
  expect(screen.getByText('Density')).toBeVisible();
  expect(sample).toHaveBeenCalledTimes(100);

  nextStage();
  fireEvent.change(screen.getByRole('slider', { name: /Sample size/ }), { target: { value: 200 } });
  expect(sample).toHaveBeenCalledTimes(300);
  expect(bars('.reference-bar')).toHaveLength(15);
  expect(screen.getByText('k = ⌈√200⌉ = 15')).toBeVisible();
  fireEvent.click(screen.getByText('View bin counts and intervals'));
  for (const label of [/^Selected/, /^Reference/]) {
    expect(counts(label).reduce((sum, n) => sum + n, 0)).toBe(200);
  }
  fireEvent.click(screen.getByRole('button', { name: 'Hide reference bins' }));
  expect(bars('.reference-bar')).toHaveLength(0);
  expect(screen.queryByText(/perfect|optimal/i)).toBeNull();
});

it('fits a narrow chart without taking a fresh sample or dropping identical values', () => {
  const sample = vi.spyOn(jStat.normal, 'sample').mockReturnValue(2);
  let resize;
  const disconnect = vi.fn();
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback) { resize = callback; }
    observe() {}
    disconnect = disconnect;
  });
  const view = render(<Histogram />);
  act(() => resize([{ contentRect: { width: 260 } }]));
  expect(screen.getByRole('img')).toHaveAttribute('viewBox', '0 0 260 360');
  expect(bars()).toHaveLength(10);
  expect(bars().filter(bar => attribute(bar, 'height') > 0)).toHaveLength(1);
  expect(bars()[5]).toHaveTextContent('Count: 100');
  expect(sample).toHaveBeenCalledTimes(100);
  view.unmount();
  expect(disconnect).toHaveBeenCalledOnce();
});
