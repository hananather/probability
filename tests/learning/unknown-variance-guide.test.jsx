import React, { StrictMode } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import UnknownVariance, { StepByStepGuide } from '@/components/05-estimation/5-4-ConfidenceIntervalUnknownVariance';

vi.mock('@/hooks/useMathJax', () => ({ useMathJax: () => React.useRef(null) }));
vi.mock('next/link', () => ({ default: ({ children, ...props }) => <a {...props}>{children}</a> }));

afterEach(() => vi.useRealTimers());
const button = name => screen.getByRole('button', { name });
const enter = value => fireEvent.change(screen.getByRole('textbox'), { target: { value } });
const check = value => { enter(value); fireEvent.click(button('Check')); };

it('keeps working optional, offers a retry, and never advances from stale feedback', () => {
  vi.useFakeTimers();
  const onInsight = vi.fn();
  render(<StepByStepGuide onInsight={onInsight} />);
  expect(screen.getByRole('textbox', { name: /sample mean in mm/ })).toBeVisible();
  expect(screen.queryByText(/23\.633/)).toBeNull();
  fireEvent.click(button('Show calculation'));
  expect(screen.getByText(/23\.633333/)).toBeVisible();
  fireEvent.click(button('Hide calculation'));
  for (const value of ['  ', '23.633 mm', '1e999', '23.633x']) {
    check(value);
    expect(screen.getByRole('status')).toHaveTextContent(/Enter a number/);
  }
  check('23.6');
  expect(screen.getByRole('status')).toHaveTextContent(/divide by the number of bearings/);
  check('23.633');
  expect(button('Next step')).toBeVisible();
  enter('24');
  act(() => vi.advanceTimersByTime(3000));
  expect(screen.getByRole('textbox', { name: /sample mean in mm/ })).toHaveValue('24');
  expect(screen.queryByRole('button', { name: 'Next step' })).toBeNull();
  expect(onInsight).not.toHaveBeenCalled();
});

it('carries working digits forward, accepts equivalent values, and records only a checked final answer once', () => {
  const onInsight = vi.fn();
  render(<StrictMode><StepByStepGuide onInsight={onInsight} /></StrictMode>);
  const answers = [' 23.6330 ', '5.0', '2.57058183563631', '.233333333', '0.6', '23.034'];
  const prior = [null, null, /5 degrees/, /0\.571548/, /2\.570582.*0\.233333/, /23\.633333.*0\.599802/];
  answers.forEach((value, index) => {
    const input = screen.getByRole('textbox');
    if (index > 0) expect(input).toHaveFocus();
    if (prior[index]) expect(input).toHaveAccessibleDescription(prior[index]);
    if (index === 1) {
      check('5.0001');
      expect(input).toHaveAttribute('aria-invalid', 'true');
    }
    if (index === 5) {
      check('23.033');
      expect(input).toHaveAttribute('aria-invalid', 'true');
    }
    enter(value);
    expect(onInsight).not.toHaveBeenCalled();
    fireEvent.submit(input.form);
    expect(screen.getByRole('status')).toHaveTextContent(/^Correct/);
    if (index < 5) fireEvent.click(button('Next step'));
  });
  expect(screen.getByRole('status')).toHaveTextContent(/23\.034 mm and 24\.233 mm/);
  fireEvent.click(button('Check'));
  expect(onInsight).toHaveBeenCalledExactlyOnceWith('completedGuide');
});

it('matches the sample SD and t interval to the original data in each practice solution', () => {
  render(<UnknownVariance />);
  fireEvent.click(button(/^Practice Apply/));
  // Independent two-sided critical values for 99% (df 7), 90% (df 4) and 95% (df 9).
  for (const [title, critical] of [
    ['Medical Research', 3.49948329735047],
    ['Manufacturing Quality', 2.13184678632665],
    ['Environmental Science', 2.2621571627982],
  ]) {
    fireEvent.click(button(title));
    const problem = screen.getByRole('heading', { name: title }).parentElement;
    const data = within(problem).getByText(/^\d+(\.\d+)?, /).textContent.split(', ').map(Number);
    const mean = data.reduce((sum, x) => sum + x, 0) / data.length;
    const sd = Math.sqrt(data.reduce((sum, x) => sum + (x - mean) ** 2, 0) / (data.length - 1));
    const margin = critical * sd / Math.sqrt(data.length);
    const low = (mean - margin).toFixed(2);
    const high = (mean + margin).toFixed(2);
    fireEvent.click(button('Show Solution'));
    const solution = within(screen.getByRole('heading', { name: 'Solution:' }).parentElement);
    expect(solution.getByText(sd.toFixed(3))).toBeVisible();
    expect(solution.getByText('[' + low + ', ' + high + ']')).toBeVisible();
    const interpretation = solution.getByText(/We are \d+% confident/);
    expect(interpretation).toHaveTextContent(low);
    expect(interpretation).toHaveTextContent(high);
  }
});
