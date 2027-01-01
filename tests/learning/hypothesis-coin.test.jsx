import { renderToString } from 'react-dom/server';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import HypothesisTestingFundamentals from '@/components/06-hypothesis-testing/6-1-1-HypothesisTestingFundamentals';

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const click = name => fireEvent.click(screen.getByRole('button', { name }));
const advance = ms => act(() => vi.advanceTimersByTime(ms));

it('sends all bar labels in the first HTML so React can hydrate the chart', () => {
  const markup = renderToString(<HypothesisTestingFundamentals />);
  expect(markup).toContain('<title>5 heads · 24.61%</title>');
  expect(markup.match(/<title>\d+ heads · /g)).toHaveLength(11);
  expect(markup).not.toContain('<title></title>');
});

it('waits for each planned count and separates random samples from the 30% comparison', () => {
  const { container } = render(<HypothesisTestingFundamentals />);
  const coin = vi.spyOn(Math, 'random').mockReturnValue(0.75);
  click('Complete All 10');
  advance(2000);
  expect(screen.getByText('Flips: 4/10')).toBeInTheDocument();
  expect(screen.queryByText('p-value:')).toBeNull();
  expect(container.querySelector('.p-value-bar')).toBeNull();
  advance(3000);
  expect(screen.getByText(/With 0 heads in 10 flips/)).toHaveTextContent('0.10%');
  expect(container.querySelectorAll('.p-value-bar')).toHaveLength(1);

  let flip = 0;
  coin.mockImplementation(() => ++flip <= 41 ? 0.25 : 0.75);
  click('Run 100 Flips');
  advance(500);
  expect(screen.getByText('Flips: 50/100')).toBeInTheDocument();
  expect(screen.queryByText('Your two samples')).toBeNull();
  expect(screen.getAllByText('p-value:')).toHaveLength(1);
  advance(500);
  expect(screen.getByText('0/10 heads')).toBeInTheDocument();
  expect(screen.getByText('41/100 heads').parentElement).toHaveTextContent('4.43%');
  expect(screen.getByText('3 heads in 10 flips').parentElement).toHaveTextContent('17.19%');
  expect(screen.getByText('30 heads in 100 flips').parentElement).toHaveTextContent('0.0039%');

  const count = screen.getByRole('slider', { name: /Number of heads/i });
  for (const [value, probability, decision] of [
    [50, '53.98%', 'Fail to reject'],
    [42, '6.66%', 'Fail to reject'],
    [41, '4.43%', 'Reject'],
    [30, '<0.01%', 'Reject'],
  ]) {
    fireEvent.change(count, { target: { value } });
    expect(screen.getAllByText(probability).length).toBeGreaterThan(0);
    expect(screen.getByText(decision + ' the fair-coin hypothesis at the 5% level.')).toBeInTheDocument();
  }
});

it('cancels pending flips and section reveals on reset and unmount', () => {
  const { unmount } = render(<HypothesisTestingFundamentals />);
  for (const button of ['Flip Once', 'Complete All 10', 'Run 100 Flips']) {
    if (button === 'Run 100 Flips') {
      click('Complete All 10');
      advance(5000);
    }
    click(button);
    advance(250);
    click('Start Over');
    advance(6000);
    expect(screen.getByText('Flips: 0/10')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Run 100 Flips' })).toBeNull();
    expect(screen.queryByRole('slider')).toBeNull();
  }
  click('Complete All 10');
  unmount();
  const random = vi.spyOn(Math, 'random');
  advance(6000);
  expect(random).not.toHaveBeenCalled();
});

it('keeps an unfinished graph neutral and includes extreme outcomes outside the usual view', () => {
  vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 216 });
  const { container } = render(<HypothesisTestingFundamentals />);
  const coin = vi.spyOn(Math, 'random').mockReturnValue(0.25);
  const small = screen.getByRole('img', { name: /Heads in 10 fair coin flips/ });
  expect(small).toHaveAttribute('viewBox', '0 0 216 244');
  const firstBar = small.querySelector('.bar');
  click('Complete All 10');
  advance(4200);
  expect(small.querySelector('.bar')).toBe(firstBar);
  expect(small.querySelector('.p-value-bar')).toBeNull();
  advance(800);
  expect(small).toHaveTextContent('100.00%');
  let flip = 0;
  coin.mockImplementation(() => ++flip <= 99 ? 0.25 : 0.75);
  click('Run 100 Flips');
  advance(1000);
  const large = screen.getByRole('img', { name: /Heads in 100 fair coin flips.*99\).*99.99%/ });
  expect(large.querySelectorAll('.bar')).toHaveLength(101);
  expect(large.querySelectorAll('.p-value-bar')).toHaveLength(100);
  expect(large).toHaveTextContent('>99.99%');
  expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
});
