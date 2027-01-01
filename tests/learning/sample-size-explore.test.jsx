import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import SampleSizeCalculation from '@/components/05-estimation/5-3-SampleSizeCalculation';
import { planNormalMeanSampleSize } from '@/lib/statistics/sampleSizePlanning';

vi.mock('@/hooks/useMathJax', () => ({ useMathJax: () => React.useRef(null) }));
vi.mock('next/link', () => ({ default: ({ children, ...props }) => <a {...props}>{children}</a> }));

const chartName = 'Sample size calculator exploration chart';
const button = name => screen.getByRole('button', { name });
const click = name => fireEvent.click(button(name));

function openCalculator() {
  // Give only the calculator SVG a layout width. Its D3 data and scales are real.
  vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
    return { width: this.getAttribute('aria-label') === chartName ? 280 : 0 };
  });
  render(<SampleSizeCalculation />);
  click(/^Practice Calculators/);
}

function expectChoice(group, selected, count) {
  const choices = within(screen.getByRole('group', { name: group }));
  expect(choices.getAllByRole('button', { pressed: true })).toEqual([button(selected)]);
  expect(choices.getAllByRole('button', { pressed: false })).toHaveLength(count - 1);
}

it('makes each relationship available without hovering and renders the table only when opened', async () => {
  render(<SampleSizeCalculation />);
  const chart = screen.getByRole('img', { name: 'Sample size relationship chart' });
  expect(chart).toHaveAccessibleDescription(/σ at 15.*confidence at 95%/);
  expect(screen.queryByRole('table', { hidden: true })).toBeNull();
  fireEvent.click(screen.getByText('See the counts at each point'));
  await screen.findByRole('table');
  for (const [name, parameter, count] of [
    ['Margin of Error', 'E', 41],
    ['Population Variability', 'sigma', 51],
    ['Confidence Level', 'confidence', 8],
  ]) {
    click(name);
    const rows = screen.getByRole('table').tBodies[0].rows;
    expect(rows).toHaveLength(count);
    for (const row of rows) {
      const x = Number(row.cells[0].textContent);
      const plan = planNormalMeanSampleSize({ sigma: 15, E: 2, confidence: 95, [parameter]: x });
      expect(row.cells[1].textContent).toBe(plan.unroundedN.toFixed(4));
      expect(Number(row.cells[2].textContent)).toBe(plan.n);
    }
  }
});

it('exposes one active choice per control group and keeps keyboard focus on the chosen button', () => {
  render(<SampleSizeCalculation />);
  expectChoice('Learning path', /^Foundations Core/, 3);
  const practice = button(/^Practice Calculators/);
  practice.focus();
  fireEvent.click(practice);
  expect(practice).toHaveFocus();
  expectChoice('Learning path', /^Practice Calculators/, 3);
  expectChoice('Calculator view', 'Calculate', 2);
  click('Explore');
  expectChoice('Calculator view', 'Explore', 2);
  expectChoice('Parameter to vary', 'Vary Error', 3);
  click('Vary Std Dev');
  expectChoice('Parameter to vary', 'Vary Std Dev', 3);
  click(/^Applications Real/);
  expectChoice('Learning path', /^Applications Real/, 3);
});

it('describes the current plan and lists exactly the plotted values for all three parameters', () => {
  openCalculator();
  click('Explore');
  const chart = screen.getByRole('img', { name: chartName });
  expect(chart).toHaveAccessibleDescription(/n = 217.*Current σ 15.*Current E 2.*Confidence level 95%/);
  expect(document.getElementById(chart.getAttribute('aria-details'))).toContainElement(screen.getByText('View chart values'));
  fireEvent.click(screen.getByText('View chart values'));
  for (const [choice, key, count] of [['Vary Error', 'E', 46], ['Vary Std Dev', 'sigma', 51], ['Vary Confidence', 'confidence', 8]]) {
    click(choice);
    const curve = [...chart.querySelectorAll('path')].find(path => Array.isArray(path.__data__));
    const rows = screen.getByRole('table').tBodies[0].rows;
    expect(rows).toHaveLength(count);
    expect([...rows].map(row => ({
      x: Number(row.cells[0].textContent), y: Number(row.cells[1].textContent),
    }))).toEqual(curve.__data__);
    for (const { x, y } of curve.__data__) {
      expect(y).toBe(planNormalMeanSampleSize({ sigma: 15, E: 2, confidence: 95, [key]: x }).n);
    }
  }
});

it('includes the current count outside the chart series and explains invalid inputs without a count or table', () => {
  openCalculator();
  const changeMargin = value => fireEvent.change(screen.getByRole('spinbutton', { name: /Margin of Error/ }), { target: { value } });
  fireEvent.change(screen.getByRole('spinbutton', { name: /Population SD/ }), { target: { value: '1.7' } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Confidence Level' }), { target: { value: '98' } });
  changeMargin('0.1');
  click('Explore');
  expect(screen.getByRole('img', { name: chartName })).toHaveAccessibleDescription(/n = 1565/);
  for (const value of ['', '1e-200']) {
    click('Calculate');
    changeMargin(value);
    click('Explore');
    const chart = screen.getByRole('img', { name: chartName });
    expect(chart).toHaveAccessibleDescription(value ? /cannot be represented safely/ : /finite margin of error/);
    expect(chart).not.toHaveAccessibleDescription(/n =/);
    expect(screen.queryByText('View chart values')).toBeNull();
  }
});

it('preserves a valid current count if another plotted value exceeds the safe integer range', () => {
  openCalculator();
  for (const name of [/Population SD/, /Margin of Error/]) {
    fireEvent.change(screen.getByRole('spinbutton', { name }), { target: { value: '1e8' } });
  }
  click('Explore');
  const chart = screen.getByRole('img', { name: chartName });
  expect(chart).toHaveAccessibleDescription(/n = 4.*too large to represent/);
  expect(chart).not.toHaveAttribute('aria-details');
  expect(screen.queryByText('View chart values')).toBeNull();
  click('Vary Confidence');
  expect(chart).toHaveAttribute('aria-details');
  expect(screen.getByText('View chart values')).toBeVisible();
});
