import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import Lesson, {
  NormalApproximationValidator, ProportionCIBuilder,
} from '@/components/05-estimation/5-5-ProportionConfidenceInterval';

vi.mock('@/hooks/useMathJax', () => ({ useMathJax: () => React.useRef(null) }));
vi.mock('next/link', () => ({ default: ({ children, ...props }) => <a {...props}>{children}</a> }));

const enter = (name, value) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
const click = name => fireEvent.click(screen.getByRole('button', { name }));
const result = () => screen.queryByText(/Wald interval for p/);

it('keeps the expected-count guideline inclusive at both ends and displays hundredths', () => {
  render(<NormalApproximationValidator />);
  enter(/^Sample Size/, '100');
  for (const p of ['0.10', '0.90']) {
    enter(/^True Proportion/, p);
    expect(screen.getByText('Conditions Met')).toBeVisible();
  }
  enter(/^True Proportion/, '0.91');
  expect(screen.getByText('Conditions Not Met')).toBeVisible();
  enter(/^Sample Size/, '83');
  enter(/^True Proportion/, '0.12');
  expect(screen.getByText('np = 9.96')).toBeVisible();
  expect(screen.getByText('Conditions Not Met')).toBeVisible();
});

it('lets students edit both counts without silently changing their data or showing an invalid interval', () => {
  const { container } = render(<ProportionCIBuilder />);
  expect(result()).toBeVisible();
  for (const n of ['', '0', '2.5', '100']) {
    enter(/^Sample Size/, n);
    expect(screen.getByRole('status')).toBeVisible();
    expect(screen.getByLabelText(/^Success Count/)).toHaveValue(493);
    expect(result()).toBeNull();
    expect(container.textContent).not.toMatch(/NaN|Infinity/);
  }
  for (const x of ['', '-1', '2.5', '101']) {
    enter(/^Success Count/, x);
    expect(screen.getByRole('status')).toHaveTextContent(/between 0 and 100/);
    expect(result()).toBeNull();
  }
  for (const x of ['0', '100']) {
    enter(/^Success Count/, x);
    expect(screen.getByRole('status')).toHaveTextContent(/still uncertain/);
    expect(result()).toBeNull();
  }
  enter(/^Success Count/, '99');
  expect(screen.getByRole('status')).toHaveTextContent(/may be unreliable/);
  enter(/^Success Count/, '90');
  expect(screen.getByText('Failures 10 ≥ 10')).toBeVisible();
  expect(screen.getByText('[84.1%, 95.9%]')).toBeVisible();
  expect(screen.queryByRole('status')).toBeNull();
});

it('explains a rounded count and retains the requested proportion when n changes', () => {
  render(<ProportionCIBuilder />);
  click('Proportion Input');
  for (const p of ['', '-0.1', '1.2']) {
    enter(/^Sample Proportion/, p);
    expect(screen.getByRole('status')).toHaveTextContent(/between 0 and 1/);
    expect(result()).toBeNull();
  }
  enter(/^Sample Proportion/, '0.333');
  enter(/^Sample Size/, '100');
  expect(screen.getByRole('status')).toHaveTextContent(/33 successes in 100 trials.*nearest whole count/);
  expect(screen.getByLabelText(/^Sample Proportion/)).toHaveValue(0.333);
  click('Count Input');
  expect(screen.getByLabelText(/^Success Count/)).toHaveValue(33);
  expect(screen.getByText('[23.8%, 42.2%]')).toBeVisible();
});

it('defers unopened modes and keeps the student’s inputs when revisiting a calculation', () => {
  render(<Lesson />);
  expect(screen.queryByText('Count Input')).toBeNull();
  click(/^Practice/);
  enter(/^Success Count/, '330');
  click('Show Calculation Steps');
  click(/^Examples/);
  expect(screen.queryByRole('button', { name: 'Hide Calculation Steps' })).toBeNull();
  click(/^Practice/);
  expect(screen.getByLabelText(/^Success Count/)).toHaveValue(330);
  expect(screen.getByRole('button', { name: 'Hide Calculation Steps' })).toBeVisible();
});
