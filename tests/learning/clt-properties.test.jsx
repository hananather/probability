import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import CLTProperties from '@/components/04-descriptive-statistics-sampling/4-6-central-limit-theorem/4-6-2-CLTProperties';

it('opens the CLT lesson with a populated comparison of theory and practice', () => {
  render(<CLTProperties />);
  const comparison = screen.getByRole('region', { name: 'CLT Requirements vs Reality' });
  const table = within(comparison).getByRole('table');
  expect(within(table).getAllByRole('columnheader').map(cell => cell.textContent))
    .toEqual(['Aspect', 'Theory', 'Practice']);
  const rows = Array.from(table.tBodies[0].rows);
  expect(rows).toHaveLength(4);
  for (const row of rows) {
    expect(row.cells).toHaveLength(3);
    for (const cell of row.cells) expect(cell).toHaveTextContent(/\S/);
  }
});

it('shows both worked examples with probabilities calculated before rounding the z-scores', () => {
  render(<CLTProperties />);
  for (const [example, standardError, probability] of [
    [/Exam Scores/i, /1\.57/, /0\.0000672/],
    [/Blood Pressure Study/i, /2\.2/, /0\.13766/],
  ]) {
    const card = within(screen.getByRole('heading', { name: example }).parentElement);
    const steps = card.getAllByRole('heading', { name: /^Step [1-4]/ });
    expect(steps).toHaveLength(4);
    const formulas = steps.map(step => within(step.parentElement).getByRole('region'));
    for (const formula of formulas) {
      expect(formula).toBeVisible();
      expect(formula).toHaveTextContent(/\d/);
    }
    expect(formulas[1]).toHaveTextContent(standardError);
    expect(formulas[3]).toHaveTextContent(probability);
  }
});

it('updates the distribution and standard error when the student changes sample size', () => {
  render(<CLTProperties />);
  fireEvent.click(screen.getByRole('button', { name: 'Visualize Sample Size Effect' }));
  const size = screen.getByRole('slider', { name: /Sample Size \(n\)/i });
  for (const n of [25, 100]) {
    fireEvent.change(size, { target: { value: n } });
    const plot = screen.getByRole('img', { name: 'Sampling distribution of the mean for n = ' + n });
    expect(plot).toHaveTextContent('SE = ' + (1 / Math.sqrt(n)).toFixed(3));
    const curve = Array.from(plot.querySelectorAll('path')).find(path => Array.isArray(path.__data__));
    expect(Math.max(...curve.__data__.map(point => point.y))).toBeCloseTo(Math.sqrt(n / (2 * Math.PI)));
    // Negative y coordinates put the density peak above the plotting area.
    expect(curve.getAttribute('d')).not.toMatch(/NaN|Infinity|,-\d/);
  }
});
