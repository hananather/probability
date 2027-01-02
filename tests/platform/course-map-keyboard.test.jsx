import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import ConceptFlowchart from '@/components/shared/ConceptFlowchart';
import Example from '@/components/landing/map/Example';

vi.mock('next/link', () => ({ default: ({ children, href, ...props }) => {
  delete props.prefetch;
  return <a href={href} {...props}>{children}</a>;
} }));
const button = name => screen.getByRole('button', { name });
const output = () => screen.getByRole('status');
const chapter = num => button(new RegExp('^Chapter ' + num + ' · '));

describe('course overview', () => {
  it('renders the whole course, working first link and dice without waiting for hydration', () => {
    const html = renderToString(<ConceptFlowchart />);
    expect(html).toContain('Could chance alone explain');
    expect(html).toContain('Roll fair dice');
    expect(html).toContain('href="/chapter1"');
    expect(html).not.toMatch(/hover|arrow key|press enter|Start Learning|Key formulas|cm-tile/i);
    expect(html.match(/class="wheel-button"/g)).toHaveLength(7);
  });

  it('keeps both dice and the rolling sample consistent across visits to the overview', () => {
    const { container } = render(<ConceptFlowchart />);
    const values = () => [...container.querySelectorAll('.roll-grid span')].map(el => Number(el.textContent));
    const before = values();
    expect(before).toHaveLength(12);
    vi.spyOn(Math, 'random').mockReturnValue(.999999);
    fireEvent.click(button('Roll fair dice'));
    expect(values()).toEqual([...before.slice(1), 12]);
    const average = (values().reduce((sum, n) => sum + n, 0) / 12).toFixed(2);
    expect(output()).toHaveTextContent('6 and 6 give 12');
    expect(output()).toHaveTextContent(average);
    fireEvent.click(chapter(3));
    fireEvent.click(button('Course overview'));
    expect(values()).toEqual([...before.slice(1), 12]);
  });

  it('leaves arrow keys and the rest of the page alone and gives every chapter a direct link', () => {
    render(<><input aria-label="Search" /><ConceptFlowchart /></>);
    expect(button('Course overview')).toHaveAttribute('aria-pressed', 'true');
    const first = chapter(1);
    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Home', 'End']) {
      expect(fireEvent.keyDown(first, { key })).toBe(true);
      expect(fireEvent.keyDown(screen.getByLabelText('Search'), { key })).toBe(true);
    }
    for (let n = 1; n <= 7; n++) {
      fireEvent.click(chapter(n), { detail: 1 });
      const link = screen.getByRole('link', { name: 'Open chapter ' + n });
      expect(link).toHaveAttribute('href', '/chapter' + n);
      expect(link.querySelector('button')).toBeNull();
      expect(chapter(n)).toHaveAttribute('aria-pressed', 'true');
      expect(button('Try an example')).toHaveAttribute('aria-haspopup', 'dialog');
    }
    fireEvent.keyDown(screen.getByLabelText('Search'), { key: 'Escape' });
    expect(chapter(7)).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(chapter(7), { key: 'Escape' });
    expect(button('Course overview')).toHaveFocus();
    fireEvent.click(button('Course overview'), { detail: 0 });
    expect(button('Roll fair dice')).toHaveFocus();
    expect(button('Course overview')).toHaveAttribute('aria-pressed', 'true');
  });

  it('sends keyboard users straight to the chosen link and preserves it through other tab stops', () => {
    render(<ConceptFlowchart />);
    act(() => chapter(4).focus());
    fireEvent.click(chapter(4), { detail: 0 });
    const link = screen.getByRole('link', { name: 'Open chapter 4' });
    expect(link).toHaveFocus();
    act(() => chapter(5).focus());
    expect(link).toHaveAttribute('href', '/chapter4');
    fireEvent.click(chapter(5), { detail: 0 });
    expect(link).toHaveAttribute('href', '/chapter5');
    expect(link).toHaveFocus();
  });

  it('ignores a crossed node, previews a deliberate hover and restores the pinned choice on exit', () => {
    vi.useFakeTimers();
    try {
      render(<ConceptFlowchart />);
      fireEvent.click(chapter(3), { detail: 1 });
      fireEvent.pointerEnter(chapter(4));
      act(() => vi.advanceTimersByTime(40));
      fireEvent.pointerLeave(chapter(4));
      act(() => vi.advanceTimersByTime(160));
      expect(chapter(3)).toHaveAttribute('aria-pressed', 'true');
      fireEvent.pointerEnter(chapter(2));
      act(() => vi.advanceTimersByTime(160));
      expect(chapter(2)).toHaveAttribute('aria-pressed', 'true');
      fireEvent.pointerLeave(screen.getByRole('region', { name: 'Interactive course map' }));
      expect(chapter(3)).toHaveAttribute('aria-pressed', 'true');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('optional chapter examples', () => {
  it('keeps the same pairs and selection when arranging, rolling and switching to a tail', () => {
    const { container, rerender } = render(<Example number={1} />);
    const tiles = () => Array.from(container.querySelectorAll('.cm-tile'));
    const original = tiles();
    expect(container.querySelectorAll('.cm-hit')).toHaveLength(6);
    fireEvent.click(button('Sum 12'));
    expect(output()).toHaveTextContent('2.8%');
    fireEvent.click(button('By pair'));
    expect(tiles().every((tile, i) => tile === original[i])).toBe(true);
    expect(original[35]).toHaveAttribute('transform', 'translate(415 258)');
    expect(original[35]).toHaveClass('cm-hit');
    fireEvent.click(original[0]);
    expect(output()).toHaveTextContent('Dice show 1 and 1');
    vi.spyOn(Math, 'random').mockReturnValue(0.999999);
    fireEvent.click(button('Roll dice'));
    expect(output()).toHaveTextContent('Dice show 6 and 6');
    fireEvent.click(button('Sum 7'));
    rerender(<Example number={2} />);
    expect(button('By pair')).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelectorAll('.cm-hit')).toHaveLength(21);
    fireEvent.click(button('At least 8'));
    expect(output()).toHaveTextContent('15 of 36');
    fireEvent.click(button('At least 2'));
    expect(output()).toHaveTextContent('100.0%');
  });

  it('keeps keyboard access to every pair without adding 36 tab stops', () => {
    render(<Example number={1} />);
    const seven = button('Sum 7');
    const seen = new Set();
    for (let i = 0; i < 6; i++) {
      fireEvent.click(seven);
      seen.add(output().textContent);
    }
    expect(seen.size).toBe(6);
    expect(within(screen.getByRole('group', { name: 'Select a sum' })).getAllByRole('button')).toHaveLength(11);
  });

  it('updates the shaded region, sampling error, mean and fit on input', () => {
    const { rerender } = render(<Example number={3} />);
    fireEvent.click(button('±1 mm'));
    expect(output()).toHaveTextContent('19.74%');
    rerender(<Example number={5} />);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '64' } });
    expect(output()).toHaveTextContent('95.45%');
    rerender(<Example number={6} />);
    expect(output()).toHaveTextContent('4.55%');
    rerender(<Example number={4} />);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '15' } });
    expect(output()).toHaveTextContent('median is 60');
    rerender(<Example number={7} />);
    fireEvent.click(button('15'));
    expect(output()).toHaveTextContent('-6.5');
  });
});
