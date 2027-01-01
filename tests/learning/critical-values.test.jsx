import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import ConfidenceIntervalKnownVariance from '@/components/05-estimation/5-2-1-ConfidenceIntervalKnownVariance';

vi.mock('@/hooks/useMathJax', () => ({ useMathJax: () => React.useRef(null) }));
vi.mock('next/link', () => ({ default: ({ children, ...props }) => <a {...props}>{children}</a> }));

afterEach(() => vi.restoreAllMocks());

it('updates both tail areas and critical lines immediately, including 99.9% confidence', () => {
  vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 232 });
  render(<ConfidenceIntervalKnownVariance />);
  fireEvent.click(screen.getByRole('button', { name: /^Formal Dive/ }));
  const chart = screen.getByRole('img', { name: /Standard normal density/ });
  const [confidence] = screen.getAllByRole('slider', { name: /^Confidence Level/ });
  expect(chart).toHaveTextContent('+1.960');
  expect(screen.getByText(/Each tail contains 2.50%/)).toBeVisible();
  fireEvent.change(confidence, { target: { value: '99.9' } });
  expect(chart).toHaveTextContent('-3.291');
  expect(chart).toHaveTextContent('+3.291');
  expect(screen.getByText(/Each tail contains 0.05%/)).toBeVisible();
  expect(chart.querySelectorAll('path[fill="#ef4444"]')).toHaveLength(2);
  fireEvent.click(screen.getByRole('checkbox', { name: 'Show Areas' }));
  expect(chart.querySelectorAll('path[fill="#ef4444"]')).toHaveLength(0);
  expect(chart).toHaveTextContent('+3.291');
  expect(chart.innerHTML).not.toMatch(/NaN|Infinity/);
});
