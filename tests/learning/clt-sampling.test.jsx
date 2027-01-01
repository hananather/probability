import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import jStat from 'jstat';
import CLTSimulation from '@/components/shared/CLTSimulation';
import { useReducedMotion } from '@/hooks/useReducedMotion';

vi.mock('@/hooks/useReducedMotion', () => ({ useReducedMotion: vi.fn() }));

beforeEach(() => {
  useReducedMotion.mockReturnValue(true);
  vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 800, height: 650 });
  vi.spyOn(jStat.beta, 'sample').mockReturnValue(0.27);
});

afterEach(() => vi.useRealTimers());

const click = name => fireEvent.click(screen.getByRole('button', { name }));
const change = (name, value) => fireEvent.change(screen.getByRole('slider', { name }), { target: { value } });
const heights = container => Array.from(container.querySelectorAll('rect.bar, .bar rect'), bar => Number(bar.getAttribute('height')));

function expectEmpty(container) {
  expect(screen.queryByText(/\b[1-9]\d* sample means? collected/)).toBeNull();
  expect(heights(container).some(height => height > 0)).toBe(false);
}

it('adds one mean per sample and preserves past means when only the batch size changes', () => {
  const { container } = render(<CLTSimulation />);
  click('Drop Samples');
  expect(screen.getByText(/\b10 sample means collected/)).toBeVisible();
  expect(jStat.beta.sample).toHaveBeenCalledTimes(100);
  change(/Number of Samples/i, 1);
  expect(screen.getByText(/\b10 sample means collected/)).toBeVisible();
  click('Drop Samples');
  expect(screen.getByText(/\b11 sample means collected/)).toBeVisible();
  expect(jStat.beta.sample).toHaveBeenCalledTimes(110);
  click('Reset');
  expectEmpty(container);
});

it('keeps the histogram and count when hiding and restoring the normal overlay', () => {
  const { container } = render(<CLTSimulation />);
  click('Drop Samples');
  const bars = heights(container);
  expect(bars.some(height => height > 0)).toBe(true);
  const overlay = screen.getByRole('checkbox', { name: /Show normal distribution overlay/i });
  for (const checked of [false, true]) {
    fireEvent.click(overlay);
    expect(overlay.checked).toBe(checked);
    expect(heights(container)).toEqual(bars);
    expect(screen.getByText(/\b10 sample means collected/)).toBeVisible();
  }
});

it.each([
  [/Sample Size \(n\)/i, 5, 5, 2, 5],
  [/Alpha \(α\)/i, 3, 10, 3, 5],
  [/Beta \(β\)/i, 4, 10, 2, 4],
])('clears incompatible means when changing %s and samples from the new settings', (label, value, n, alpha, beta) => {
  const { container } = render(<CLTSimulation />);
  click('Drop Samples');
  expect(screen.getByText(/\b10 sample means collected/)).toBeVisible();
  change(label, value);
  expectEmpty(container);
  jStat.beta.sample.mockClear();
  change(/Number of Samples/i, 1);
  click('Drop Samples');
  expect(screen.getByText(/\b1 sample mean collected/)).toBeVisible();
  expect(jStat.beta.sample).toHaveBeenCalledTimes(n);
  expect(jStat.beta.sample).toHaveBeenLastCalledWith(alpha, beta);
});

it('does not claim that 30 repetitions make samples of size one bell-shaped', () => {
  render(<CLTSimulation />);
  change(/Sample Size \(n\)/i, 1);
  change(/Number of Samples/i, 30);
  click('Drop Samples');
  expect(screen.getByText(/\b30 sample means collected/)).toBeVisible();
  expect(jStat.beta.sample).toHaveBeenCalledTimes(30);
  expect(screen.queryByText(/becoming bell-shaped|reach n\s*=\s*30/i)).toBeNull();
});

it('reports every mean when an animated batch finishes, without needing another interaction', async () => {
  vi.useFakeTimers();
  useReducedMotion.mockReturnValue(false);
  const { container } = render(<CLTSimulation />);
  click('Drop Samples');
  await act(async () => { await vi.advanceTimersByTimeAsync(10000); });
  expect(screen.getByText(/\b10 sample means collected/)).toBeVisible();
  expect(heights(container).some(height => height > 0)).toBe(true);
  expect(screen.getByRole('button', { name: 'Drop Samples' })).toBeEnabled();
});

it('cancels an animated batch on reset so late callbacks cannot restore old means', async () => {
  vi.useFakeTimers();
  useReducedMotion.mockReturnValue(false);
  const { container } = render(<CLTSimulation />);
  click('Drop Samples');
  await act(async () => { await vi.advanceTimersByTimeAsync(300); });
  click('Reset');
  jStat.beta.sample.mockClear();
  await act(async () => { await vi.advanceTimersByTimeAsync(10000); });
  expect(jStat.beta.sample).not.toHaveBeenCalled();
  expectEmpty(container);
  expect(screen.getByRole('button', { name: 'Drop Samples' })).toBeEnabled();
});

it('bounds moving points for 100 samples of 50 and counts even the unanimated samples', async () => {
  vi.useFakeTimers();
  useReducedMotion.mockReturnValue(false);
  // Only the first sample of each ten is animated. Make the others land in a different bin.
  let observations = 0;
  jStat.beta.sample.mockImplementation(() => observations++ % 500 < 50 ? 0.27 : 0.73);
  const { container } = render(<CLTSimulation />);
  change(/Sample Size \(n\)/i, 50);
  change(/Number of Samples/i, 100);
  click('Drop Samples');
  let peak = 0;
  for (let step = 0; step < 35; step++) {
    await act(async () => { await vi.advanceTimersByTimeAsync(100); });
    peak = Math.max(peak, container.querySelectorAll('.samples circle').length);
  }
  expect(peak).toBeGreaterThan(0);
  expect(peak).toBeLessThanOrEqual(250);
  expect(container.querySelectorAll('.samples circle')).toHaveLength(0);
  expect(jStat.beta.sample).toHaveBeenCalledTimes(5000);
  expect(screen.getByText(/\b100 sample means collected/)).toBeVisible();
  expect(Array.from(container.querySelectorAll('.bar text'), node => node.textContent).filter(Boolean))
    .toEqual(['10%', '90%']);
});

it('discards landed and pending means when n changes mid-animation', async () => {
  vi.useFakeTimers();
  useReducedMotion.mockReturnValue(false);
  const { container } = render(<CLTSimulation />);
  click('Drop Samples');
  await act(async () => { await vi.advanceTimersByTimeAsync(1300); });
  expect(heights(container).some(height => height > 0)).toBe(true);
  expect(container.querySelector('.samples circle')).not.toBeNull();
  change(/Sample Size \(n\)/i, 3);
  expectEmpty(container);
  expect(container.querySelector('.samples circle')).toBeNull();
  await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
  expectEmpty(container);
  expect(screen.getByRole('button', { name: 'Drop Samples' })).toBeEnabled();
});

it('reports cumulative counts to the lesson and clears them when the population changes', () => {
  const onSampleCountChange = vi.fn();
  render(<CLTSimulation onSampleCountChange={onSampleCountChange} />);
  click('Drop Samples');
  change(/Number of Samples/i, 1);
  click('Drop Samples');
  change(/Alpha \(α\)/i, 3);
  expect(onSampleCountChange.mock.calls.flat()).toEqual([0, 10, 11, 0]);
});

it('finishes once without moving points when reduced motion is enabled mid-run', async () => {
  vi.useFakeTimers();
  useReducedMotion.mockReturnValue(false);
  const page = render(<CLTSimulation />);
  click('Drop Samples');
  await act(async () => { await vi.advanceTimersByTimeAsync(1500); });
  useReducedMotion.mockReturnValue(true);
  page.rerender(<CLTSimulation onSampleCountChange={vi.fn()} />);
  expect(screen.getByText(/10 sample means collected/)).toBeVisible();
  expect(page.container.querySelector('.samples circle')).toBeNull();
  await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
  expect(screen.getByText(/10 sample means collected/)).toBeVisible();
});
