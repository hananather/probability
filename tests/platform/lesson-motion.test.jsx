import { readFileSync } from 'node:fs';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import BinomialDistribution from '@/components/02-discrete-random-variables/2-3-3-BinomialDistribution';
import BridgeToContinuous from '@/components/03-continuous-random-variables/3-0-introduction/3-0-1-BridgeToContinuous';
import NormalTails from '@/components/06-hypothesis-testing/NormalTails';
import LineComparisonDemo from '@/components/07-linear-regression/LineComparisonDemo';
import { meanTest } from '@/lib/statistics/knownVariance';
import { MotionPreferenceContext } from '@/hooks/useReducedMotion';

vi.mock('@/hooks/useMathJax', () => ({ useMathJax: () => null }));
afterEach(() => vi.unstubAllGlobals());

const click = name => fireEvent.click(screen.getByRole('button', { name }));
const change = (el, value) => fireEvent.change(el, { target: { value: String(value) } });
const slider = name => screen.getByRole('slider', { name });

it('records one result per run and starts fresh when either coin parameter changes', () => {
  const { container } = render(<BinomialDistribution />);
  const status = screen.getByRole('status');
  change(slider(/Chance of heads/), 0);
  click('One run');
  expect(status).toHaveTextContent('0 heads in 10 flips. 1 run recorded');
  click('Run 100 times');
  expect(status).toHaveTextContent('101 runs recorded');
  expect(container.querySelector('tbody tr td:last-child')).toHaveTextContent('0.00');
  change(slider(/Chance of heads/), 1);
  expect(status).toHaveTextContent('One run gives one count');
  click('Run 100 times');
  expect(status).toHaveTextContent('10 heads in 10 flips. 100 runs recorded');
  change(slider(/Flips per run/), 1);
  expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled();
  const count = screen.getByRole('spinbutton');
  for (const value of ['', '0', '1.5', '10001']) {
    change(count, value);
    expect(screen.getByRole('button', { name: 'Run batch' })).toBeDisabled();
  }
  change(count, 3);
  click('Run 3 times');
  expect(status).toHaveTextContent('1 head in 1 flip. 3 runs recorded');
  click('Reset');
  expect(container.querySelectorAll('[data-heads] circle')).toHaveLength(0);
});

it('resets midway through fifty flips, settles on a motion change and cancels frames on exit', async () => {
  const bytes = readFileSync('public/lab-motion.wasm');
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => bytes })));
  const frames = new Map();
  let key = 0;
  vi.stubGlobal('requestAnimationFrame', fn => { frames.set(++key, fn); return key; });
  vi.stubGlobal('cancelAnimationFrame', id => frames.delete(id));
  const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
  const tree = reducedMotion => (
    <MotionPreferenceContext.Provider value={{ reducedMotion }}><BinomialDistribution /></MotionPreferenceContext.Provider>
  );
  const { container, rerender, unmount } = render(tree(false));
  change(slider(/Flips per run/), 50);
  await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce());
  await vi.waitFor(() => {
    click('One run');
    expect(frames.size).toBe(1);
  });
  clock.mockReturnValue(200);
  const first = [...frames.values()][0];
  frames.clear();
  act(() => first(200));
  expect(container.querySelector('g[opacity="0.16"]')).not.toBeNull();
  click('Reset');
  expect(frames.size).toBe(0);
  expect(container.querySelector('svg g[opacity]')).toBeNull();
  click('One run');
  expect(frames.size).toBe(1);
  rerender(tree(true));
  expect(frames.size).toBe(0);
  expect(screen.getByRole('status')).toHaveTextContent('1 run recorded');
  expect(container.querySelector('g[opacity="0.16"]')).toBeNull();
  rerender(tree(false));
  click('One run');
  expect(frames.size).toBe(1);
  unmount();
  expect(frames.size).toBe(0);
});

it('regroups without losing keyboard focus, advancing a step or changing either interval result', () => {
  const { container } = render(<BridgeToContinuous />);
  const bins = slider('Number of bins');
  expect(container.querySelectorAll('[data-bin]')).toHaveLength(10);
  click('Next');
  bins.focus();
  expect(fireEvent.keyDown(bins, { key: 'ArrowRight' })).toBe(true);
  change(bins, 11);
  expect(bins).toHaveFocus();
  expect(container.querySelectorAll('[data-bin]')).toHaveLength(11);
  expect(slider('Selected bin')).toBeVisible();
  click('Next');
  const status = screen.getByRole('status');
  expect(status).toHaveTextContent('585 of 1,000 readings');
  expect(status).toHaveTextContent('57.63%');
  const original = status.textContent;
  for (const n of [5, 10, 20, 50]) {
    click(n + ' bins');
    expect(container.querySelectorAll('[data-bin]')).toHaveLength(n);
    expect(status.textContent).toBe(original);
  }
  const lower = screen.getByRole('spinbutton', { name: 'Lower limit' });
  lower.focus();
  change(lower, '');
  expect(screen.getByRole('alert')).toBeVisible();
  expect(screen.queryByRole('status')).toBeNull();
  change(lower, 1);
  expect(lower).toHaveAttribute('aria-invalid', 'true');
  change(lower, -0.4);
  expect(lower).toHaveFocus();
  expect(screen.getByRole('status').textContent).toBe(original);
  click('Next');
  expect(screen.getByRole('status').textContent).toBe(original);
});

it('keeps both tails disjoint and independent of the significance cutoff', () => {
  const figure = (side, alpha) => {
    const test = meanTest({ sampleData: [41.125, 41.125], mu0: 40, sigma: 1.2, alpha, hypothesisType: side });
    return <NormalTails test={test} side={side} alpha={alpha} />;
  };
  const { container, rerender } = render(figure('two', 0.05));
  const getAreas = () => [...container.querySelectorAll('clipPath[id$="areas"] rect')].map(el =>
    [Number(el.getAttribute('x')), Number(el.getAttribute('width'))]);
  const [left, right] = getAreas();
  expect(left[0] + left[1]).toBeLessThan(240);
  expect(right[0]).toBeGreaterThan(240);
  expect(left[1]).toBeCloseTo(right[1], 10);
  rerender(figure('two', 0.01));
  expect(getAreas()).toEqual([left, right]);
  rerender(figure('left', 0.01));
  expect(getAreas()).toHaveLength(1);
  expect(getAreas()[0][0] + getAreas()[0][1]).toBeCloseTo(right[0]);
  rerender(figure('right', 0.01));
  expect(getAreas()).toEqual([right]);
  click('P-Value Area');
  expect(container.querySelectorAll('path[clip-path]')).toHaveLength(0);
});

it('keeps observations fixed as the user explores slopes or toggles residuals', () => {
  const { container } = render(<LineComparisonDemo />);
  const positions = () => [...container.querySelectorAll('svg[role="img"] circle')].map(e => e.outerHTML);
  const initial = positions();
  expect(initial).toHaveLength(21);
  const status = screen.getByRole('status');
  expect(status).toHaveTextContent('37.92');
  click('Optimal (Least Squares)');
  expect(status).toHaveTextContent('21.24982');
  click('Too Steep');
  expect(status).toHaveTextContent('38.63');
  click('Hide Residuals');
  expect(container.querySelectorAll('g[visibility="hidden"] line')).toHaveLength(20);
  change(slider('Slope'), 0);
  expect(status).toHaveTextContent('173.38');
  expect(positions()).toEqual(initial);
});
