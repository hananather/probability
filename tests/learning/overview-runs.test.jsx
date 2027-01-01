import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { select } from 'd3';
import jStat from 'jstat';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import Coin from '@/components/overview-components/CoinFlipSimulation';
import Dice from '@/components/overview-components/ExpectationVariance';
import Points from '@/components/overview-components/PointEstimation';
import Bootstrap from '@/components/overview-components/Bootstrapping';

vi.mock('@/hooks/useReducedMotion', () => ({ useReducedMotion: vi.fn() }));
vi.mock('@/hooks/useMathJax', () => ({ useMathJax: () => null }));
vi.mock('@/components/ui/Tutorial', () => ({ Tutorial: () => null }));

const click = name => fireEvent.click(screen.getByRole('button', { name }));
const advance = ms => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  useReducedMotion.mockReturnValue(false);
  vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 216, height: 330 });
});

afterEach(() => {
  document.querySelectorAll('svg').forEach(svg => select(svg).selectAll('*').interrupt());
  vi.useRealTimers();
});

it('does not combine coin trials at different probabilities or declare convergence by count', () => {
  render(<Coin />);
  click('Run 10 Trials');
  expect(screen.getByRole('img')).toHaveAccessibleName(/of 10 trials/);
  fireEvent.change(screen.getByRole('slider'), { target: { value: '1' } });
  expect(screen.getByRole('img')).toHaveAccessibleName(/No trials/);
  fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '3.5' } });
  expect(screen.getByRole('alert')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Run trials' })).toBeDisabled();
  fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '600' } });
  click('Run 600 Trials');
  expect(screen.getByRole('img')).toHaveAccessibleName(/600 of 600/);
  expect(screen.getByText(/Every toss has the same outcome/)).toBeVisible();
  expect(screen.queryByText(/95% CI|convergence achieved|insufficient sample/i)).toBeNull();
});

it('cancels unfinished rolls and supports an immediate second run', () => {
  render(<Dice />);
  click('Roll 10x');
  advance(200);
  click('Reset All');
  advance(1500);
  expect(screen.getByText(/Sample Distribution \(0 rolls\)/)).toBeVisible();
  click('Roll Once');
  expect(screen.getByText(/Sample Distribution \(1 rolls?\)/)).toBeVisible();
});

it('cancels unfinished points and draws exactly the requested total on restart', () => {
  const ctx = { clearRect: vi.fn(), fillRect: vi.fn(), strokeRect: vi.fn(), beginPath: vi.fn(),
    arc: vi.fn(), fill: vi.fn(), closePath: vi.fn(), stroke: vi.fn() };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
  const page = render(<Points />);
  click('Drop 1000 Samples');
  advance(200);
  click('Reset');
  ctx.arc.mockClear();
  advance(3000);
  expect(ctx.arc).not.toHaveBeenCalled();
  click('Drop 100 Samples');
  advance(1200);
  expect(ctx.arc).toHaveBeenCalledTimes(100);
  click('Drop 1000 Samples');
  page.unmount();
  advance(1200);
  expect(ctx.arc).toHaveBeenCalledTimes(100);
});

it('counts 100 resamples once, keeps the graph on reset and cancels a single resample', () => {
  const { container } = render(<Bootstrap />);
  click('Draw Sample');
  const curve = container.querySelector('.pdf');
  click('Resample ×100');
  expect(screen.getByRole('img')).toHaveAccessibleName(/100 resampled means/);
  click('Resample');
  click('Reset');
  advance(4000);
  expect(screen.getByRole('img')).toHaveAccessibleName(/0 resampled means/);
  expect(container.querySelector('.pdf')).toBe(curve);
  expect(container.querySelector('.ball-group')).toBeNull();
  click('Draw Sample');
  click('Resample ×100');
  expect(screen.getByRole('img')).toHaveAccessibleName(/100 resampled means/);
  expect(container.querySelector('.pdf')).toBe(curve);
  click('Draw Sample');
  expect(container.querySelectorAll('.histogram .bar')).toHaveLength(0);
});

it('keeps upper endpoints in the histogram and avoids an invalid normal density', () => {
  useReducedMotion.mockReturnValue(true);
  vi.spyOn(jStat.studentt, 'sample').mockReturnValue(6.4);
  const { container } = render(<Bootstrap />);
  fireEvent.change(screen.getByLabelText('Population standard deviation'), { target: { value: '0' } });
  expect(screen.getByRole('button', { name: 'Draw Sample' })).toBeDisabled();
  expect(screen.getByRole('alert')).toBeVisible();
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'studentt' } });
  fireEvent.change(screen.getByRole('slider'), { target: { value: '3' } });
  click('Draw Sample');
  click('Resample ×100');
  click('Resample');
  const bars = [...container.querySelectorAll('.histogram .bar')];
  expect(bars.reduce((sum, bar) => sum + select(bar).datum().length, 0)).toBe(101);
  expect(select(bars.at(-1)).datum()).toHaveLength(101);
});
