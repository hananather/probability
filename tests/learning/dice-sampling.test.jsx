import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import Sampling from '@/components/04-descriptive-statistics-sampling/4-5-sampling-distributions/4-5-1-SamplingDistributionsInteractive';
import {
  dice, drawPositions, emptyRun, populationMean, populationSD, recordMeans, standardError,
} from '@/components/04-descriptive-statistics-sampling/4-5-sampling-distributions/diceSampling';

vi.mock('@/components/reference-sheets/Chapter4ReferenceSheet', () => ({ Chapter4ReferenceSheet: () => null }));
afterEach(() => vi.useRealTimers());

const click = name => fireEvent.click(screen.getByRole('button', { name }));
const change = value => fireEvent.change(screen.getByRole('slider'), { target: { value } });
const total = () => [...screen.getByRole('img').querySelectorAll('[title]')]
  .reduce((sum, el) => sum + Number(el.title.split(' · ')[1]), 0);

it('matches the exact distribution of every pair of distinct dice', () => {
  expect(dice).toHaveLength(64);
  expect(populationMean).toBe(199 / 64);
  expect(populationSD).toBeCloseTo(1.6499733662623164, 12);
  const pairs = [];
  for (let i = 0; i < 64; i++) {
    for (let j = 0; j < i; j++) pairs.push((dice[i] + dice[j]) / 2);
  }
  expect(pairs).toHaveLength(2016);
  const variance = pairs.reduce((sum, mean) => sum + (mean - 199 / 64) ** 2, 0) / pairs.length;
  expect(standardError(2)).toBeCloseTo(Math.sqrt(variance), 12);
  expect(standardError(16)).toBeCloseTo(0.360053706931341, 12);
  expect(standardError(64)).toBe(0);
  const run = recordMeans(emptyRun, pairs, [63, 62]);
  expect(run.mean).toBeCloseTo(199 / 64, 12);
  expect(run.sumOfSquares / run.count).toBeCloseTo(variance, 12);
  expect(run.bins[0]).toBe(105);
  expect(run.bins[19]).toBe(10);
  expect(run.bins.reduce((a, b) => a + b, 0)).toBe(pairs.length);
});

it('selects distinct positions with repeated values and includes both endpoints', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0);
  expect(new Set(drawPositions(16)).size).toBe(16);
  const run = recordMeans(emptyRun, [1, 1.25, 5.75, 6], [1, 2]);
  expect(run.bins.slice(0, 2)).toEqual([1, 1]);
  expect(run.bins.at(-1)).toBe(2);
  expect(emptyRun.bins.every(count => count === 0)).toBe(true);
});

it('shows the population immediately and uses the highlighted values in the mean', () => {
  let seed = 475;
  vi.spyOn(Math, 'random').mockImplementation(() => (seed = 16807 * seed % 2147483647) / 2147483647);
  const { container } = render(<Sampling />);
  expect(total()).toBe(0);
  expect(screen.getByText(/mean μ ≈ 3.109/)).toBeVisible();
  const cells = [...container.querySelectorAll('.grid-cols-8 > span')];
  expect(cells).toHaveLength(64);
  for (const size of [4, 16, 2]) {
    change(size);
    click('Draw once');
    const selected = cells.filter(cell => cell.classList.contains('ring-2'));
    expect(selected).toHaveLength(size);
    const mean = selected.reduce((sum, cell) => sum + cell.textContent.codePointAt(0) - 0x2680 + 1, 0) / size;
    expect(screen.getByText(/Latest sample/)).toHaveTextContent(mean.toFixed(3));
    expect(total()).toBe(1);
  }
});

it('shows 30 more samples in the histogram and table, then starts fresh after changing n', () => {
  const back = vi.fn();
  render(<Sampling onBack={back} />);
  click('Draw 30');
  click('Draw 30');
  expect(total()).toBe(60);
  fireEvent.click(screen.getByText('View exact counts'));
  const rows = Array.from(screen.getByRole('table').tBodies[0].rows);
  expect(rows.reduce((sum, row) => sum + Number(row.cells[1].textContent), 0)).toBe(60);
  click('Choose another activity');
  expect(back).toHaveBeenCalledOnce();
  change(16);
  expect(screen.getByText('0.360')).toBeVisible();
  expect(total()).toBe(0);
  expect(screen.queryByText(/Latest sample/)).toBeNull();
  expect(screen.queryByText('Choose another activity')).toBeNull();
});

it('pauses immediately, stops on a hidden tab and cancels pending draws on reset and exit', () => {
  vi.useFakeTimers();
  const { unmount } = render(<Sampling />);
  click('Start Sampling');
  expect(total()).toBe(1);
  act(() => vi.advanceTimersByTime(3000));
  click('Pause Sampling');
  act(() => vi.advanceTimersByTime(3000));
  expect(total()).toBe(3);
  click('Resume Sampling');
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  fireEvent(document, new Event('visibilitychange'));
  hidden.mockReturnValue(false);
  fireEvent(document, new Event('visibilitychange'));
  act(() => vi.advanceTimersByTime(3000));
  expect(total()).toBe(4);
  click('Resume Sampling');
  click('Reset samples');
  act(() => vi.advanceTimersByTime(3000));
  expect(total()).toBe(0);
  click('Start Sampling');
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
