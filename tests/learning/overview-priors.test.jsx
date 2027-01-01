import { fireEvent, render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import BayesianInference from '@/components/overview-components/BayesianInference';

vi.mock('@/components/overview-components/PriorPlot', () => ({ default: () => null }));

it('uses the dragged prior directly and its complement for the other outcome', () => {
  const { container } = render(<BayesianInference />);
  const bars = container.querySelectorAll('rect.prior-bar');
  const drag = (bar, y) => {
    for (const type of ['mousedown', 'mousemove', 'mouseup']) {
      const event = new MouseEvent(type, { clientX: 50, clientY: type === 'mousedown' ? 95 : y, bubbles: true });
      Object.defineProperty(event, 'view', { value: window });
      fireEvent(type === 'mousedown' ? bar : window, event);
    }
  };
  // The chart spans 120 SVG units. At y = 30 the selected bar represents 75%.
  // Default P(+|D) = 0.75 and P(+|H) = 0.25.
  drag(bars[1], 30);
  expect(container.querySelector('#pos')).toHaveTextContent('0.625');
  expect(container.querySelector('#d_p')).toHaveTextContent('0.9');
  drag(bars[0], 30);
  expect(container.querySelector('#pos')).toHaveTextContent('0.375');
  expect(container.querySelector('#d_p')).toHaveTextContent('0.5');

  // A positive test that cannot occur has no conditional distribution.
  drag(container.querySelector('rect[data-index="1"]'), 120);
  drag(container.querySelector('rect[data-index="3"]'), 120);
  expect(container.querySelector('#pos')).toHaveTextContent('0');
  expect(container.querySelector('#d_p')).toHaveTextContent('Undefined');
  expect(container.querySelector('#h_p')).toHaveTextContent('Undefined');
});
