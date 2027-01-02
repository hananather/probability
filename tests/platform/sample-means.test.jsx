import { fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import SamplingAnimation from '@/components/04-descriptive-statistics-sampling/SamplingAnimation';

const values = [40, 50, 60, 70, 80];

describe('Chapter 4 sampling distribution', () => {
  it('matches an independent enumeration of all 3,125 equally likely ordered samples', () => {
    const counts = new Map();
    for (const a of values) for (const b of values) for (const c of values)
      for (const d of values) for (const e of values) {
        const mean = (a + b + c + d + e) / 5;
        counts.set(mean, (counts.get(mean) ?? 0) + 1);
      }
    const markup = renderToString(<SamplingAnimation />);
    expect(markup).not.toMatch(/undefined|NaN|Infinity/);
    const { container } = render(<SamplingAnimation />);
    const bars = container.querySelectorAll('g[data-mean]');
    expect(bars).toHaveLength(counts.size);
    const scale = Number(bars[0].querySelector('rect').getAttribute('height'));
    expect(scale).toBeGreaterThan(0);
    for (const bar of bars) {
      const rect = bar.querySelector('rect');
      const height = Number(rect.getAttribute('height'));
      expect(height / scale).toBeCloseTo(counts.get(Number(bar.dataset.mean)));
      expect(height + Number(rect.getAttribute('y'))).toBeCloseTo(148);
    }
    expect(counts.get(60)).toBe(381);
  });

  it('draws with replacement and keeps the distribution fixed even at both extremes', () => {
    const { container } = render(<SamplingAnimation />);
    const heights = () => [...container.querySelectorAll('rect')].map(rect => rect.getAttribute('height'));
    const baseline = heights();
    const random = vi.spyOn(Math, 'random');
    for (const [draws, mean, text] of [
      [[0, 0, 0, 0, 0], 40, '1 of 3,125'],
      [[.99, .99, .99, .99, .99], 80, '1 of 3,125'],
      [[0, .2, .4, .6, .8], 60, '381 of 3,125'],
      [[.47, .47, .47, .47, .47], 60, '381 of 3,125'],
    ]) {
      draws.forEach(r => random.mockReturnValueOnce(r));
      fireEvent.click(screen.getByRole('button', { name: 'Draw five cards' }));
      expect(screen.getByRole('status')).toHaveTextContent(text);
      expect(screen.getByRole('status')).toHaveTextContent('Mean ' + mean);
      expect(container.querySelector('g[data-mean] path').parentElement.dataset.mean).toBe(String(mean));
      expect(heights()).toEqual(baseline);
    }
    expect(random).toHaveBeenCalledTimes(20);
  });
});
