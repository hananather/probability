import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ConceptFlowchart from '@/components/shared/ConceptFlowchart';

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('next/link', () => ({ default: ({ children, ...props }) => <a {...props}>{children}</a> }));
vi.mock('@/hooks/useMathJax', async () => {
  const React = await import('react');
  return { useMathJax: () => React.useRef(null) };
});

const chapterButton = title => screen.getByRole('button', { name: title });
const opacities = map => Array.from(map.querySelectorAll('.link-group'), link => Number(link.style.opacity));

afterEach(() => vi.unstubAllGlobals());

describe('course map keyboard scope', () => {
  it('keeps native button and input keys outside the map available', () => {
    render(<><button>Start Learning</button><input aria-label="Search" /><ConceptFlowchart /></>);
    const start = screen.getByRole('button', { name: 'Start Learning' });
    expect(fireEvent.keyDown(start, { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(start, { key: ' ' })).toBe(true);
    expect(fireEvent.keyDown(screen.getByLabelText('Search'), { key: 'ArrowRight' })).toBe(true);
    expect(chapterButton('Chapter 1: Probability Foundations. Contains 5 concepts')).toHaveAttribute('aria-pressed', 'false');
  });

  it('navigates and clears concepts when the map itself has keyboard focus', () => {
    render(<ConceptFlowchart />);
    const map = screen.getByRole('group', { name: 'Course concept flowchart' });
    expect(map).toHaveAttribute('tabindex', '0');
    fireEvent.focus(map);
    expect(opacities(map).filter(value => value === 0.8)).toHaveLength(2);
    expect(fireEvent.keyDown(map, { key: 'ArrowRight' })).toBe(false);
    expect(opacities(map)).toEqual([0.8, 0.8, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1]);
    expect(chapterButton('Chapter 2: Discrete Random Variables. Contains 5 concepts')).toHaveAttribute('aria-pressed', 'true');
    expect(fireEvent.keyDown(map, { key: 'Escape' })).toBe(false);
    expect(opacities(map)).toEqual(Array(9).fill(0.2));
    expect(chapterButton('Chapter 2: Discrete Random Variables. Contains 5 concepts')).toHaveAttribute('aria-pressed', 'false');
  });

  it('highlights only incoming and outgoing connections and keeps the preview link usable after leaving', () => {
    render(<ConceptFlowchart />);
    const map = screen.getByRole('group', { name: 'Course concept flowchart' });
    const chapter = map.querySelectorAll('.node')[2];
    fireEvent.mouseEnter(chapter);
    expect(opacities(map)).toEqual([0.1, 0.8, 0.8, 0.1, 0.1, 0.1, 0.1, 0.8, 0.8]);
    fireEvent.mouseLeave(chapter);
    expect(opacities(map)).toEqual(Array(9).fill(0.2));
    const link = screen.getByRole('link', { name: 'Start Continuous RV' });
    expect(link).toHaveAttribute('href', '/chapter3');
    expect(link.querySelector('button')).toBeNull();
    fireEvent.focus(map);
    fireEvent.blur(map);
    expect(opacities(map)).toEqual(Array(9).fill(0.2));
  });

  it('opens chapters directly on mobile without promising a preview', () => {
    vi.stubGlobal('innerWidth', 390);
    render(<ConceptFlowchart />);
    expect(screen.getByText('Tap a chapter to open it')).toBeVisible();
    expect(screen.getByText('Continuous')).toBeInTheDocument();
    expect(screen.queryByText(/to see its key concepts/)).toBeNull();
    fireEvent.click(screen.getByRole('group', { name: 'Course concept flowchart' }).querySelector('.node'));
    expect(router.push).toHaveBeenCalledWith('/chapter1');
  });
});
