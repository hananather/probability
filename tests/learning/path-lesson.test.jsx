import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import PathLesson from '@/components/04-descriptive-statistics-sampling/shared/PathLesson';
import SamplingHub from '@/components/04-descriptive-statistics-sampling/4-5-sampling-distributions/4-5-0-SamplingDistributionsHub';
import CLTHub from '@/components/04-descriptive-statistics-sampling/4-6-central-limit-theorem/4-6-0-CLTHub';

const draws = vi.hoisted(() => ({ dice: vi.fn(), simulation: vi.fn() }));
vi.mock('@/components/04-descriptive-statistics-sampling/4-5-sampling-distributions/4-5-1-SamplingDistributionsInteractive', () => {
  draws.dice();
  return { default: () => <p>Dice experiment</p> };
});
vi.mock('@/components/04-descriptive-statistics-sampling/4-6-central-limit-theorem/4-6-3-CLTSimulation', () => {
  draws.simulation();
  return { default: () => <p>Simulation experiment</p> };
});

const back = () => screen.getByRole('button', { name: 'Back to Learning Paths' });
const begin = index => screen.getAllByRole('button', { name: 'Begin' })[index];

it.each([
  [SamplingHub, 0, /Interactive Sampling/, 'Dice experiment', draws.dice],
  [CLTHub, 2, /Simulation Lab/, 'Simulation experiment', draws.simulation],
])('loads only on selection and returns keyboard focus to the original choice', async (Hub, index, title, page, loaded) => {
  render(<Hub />);
  expect(begin(index)).toHaveAccessibleDescription(title);
  expect(loaded).not.toHaveBeenCalled();
  fireEvent.click(begin(index));
  expect(back()).toHaveFocus();
  expect(await screen.findByText(page)).toBeVisible();
  fireEvent.click(back());
  expect(begin(index)).toHaveFocus();
  expect(loaded).toHaveBeenCalledOnce();
});

it('keeps Back available during a failed request and retries without leaving the lesson', async () => {
  const load = vi.fn().mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ default: () => <p>Ready</p> });
  const leave = vi.fn();
  const page = render(<PathLesson load={load} onBack={leave} />);
  expect(screen.getByRole('status')).toBeVisible();
  expect(await screen.findByRole('alert')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Ready')).toBeVisible();
  expect(back()).toHaveFocus();
  page.rerender(<PathLesson load={load} onBack={leave} />);
  expect(load).toHaveBeenCalledTimes(2);
  fireEvent.click(back());
  expect(leave).toHaveBeenCalledOnce();
});

it('ignores a slow first request after switching lessons', async () => {
  let finish;
  const slow = () => new Promise(resolve => { finish = resolve; });
  const current = () => Promise.resolve({ default: () => <p>Current</p> });
  const page = render(<PathLesson load={slow} />);
  page.rerender(<PathLesson load={current} />);
  expect(await screen.findByText('Current')).toBeVisible();
  await act(async () => { finish({ default: () => <p>Older</p> }); });
  expect(screen.queryByText('Older')).toBeNull();
  expect(screen.getByText('Current')).toBeVisible();
});
