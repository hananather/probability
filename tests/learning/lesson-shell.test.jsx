import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import ChapterFourNavigation from '@/components/04-descriptive-statistics-sampling/shared/SharedNavigation';
import { Footer } from '@/components/layout/Footer';

vi.mock('next/link', () => ({
  default: ({ children, href }) => <a href={href}>{children}</a>,
}));

describe('lesson navigation', () => {
  it('keeps the study and policy links available without a second promotional row', () => {
    render(<Footer />);
    const footer = within(screen.getByRole('contentinfo'));
    const nav = footer.getByRole('navigation', { name: /student resources/i });
    expect(within(nav).getAllByRole('link').map(link => link.getAttribute('href')).sort()).toEqual([
      '/about', '/academic-integrity', '/prerequisites', '/progress', '/resources/study-tips', '/terms',
    ]);
    expect(footer.queryByText(/no signup|interactive learning platform/i)).toBeNull();
  });

  it('leaves sliders, text, disclosures and browser shortcuts alone in Chapter 4', () => {
    const navigate = vi.fn();
    const complete = vi.fn();
    render(<>
      <input type="range" aria-label="Bins" />
      <textarea aria-label="Notes" />
      <details><summary>Hint</summary></details>
      <ChapterFourNavigation currentStep={1} totalSteps={2} onNavigate={navigate} onComplete={complete} />
    </>);
    for (const el of [screen.getByLabelText('Bins'), screen.getByLabelText('Notes'), screen.getByText('Hint')]) {
      expect(fireEvent.keyDown(el, { key: 'ArrowLeft' })).toBe(true);
      expect(fireEvent.keyDown(el, { key: 'ArrowRight' })).toBe(true);
    }
    expect(fireEvent.keyDown(document.body, { key: 'ArrowLeft', altKey: true })).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
    expect(complete).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
    expect(navigate).toHaveBeenCalledExactlyOnceWith(0);
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    expect(complete).toHaveBeenCalledOnce();
  });

  it('shows the final step without offering an action that has no handler', () => {
    render(<ChapterFourNavigation currentStep={3} totalSteps={4} onNavigate={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /complete/i })).toBeNull();
    expect(screen.getByRole('button', { name: /previous/i })).toBeEnabled();
  });
});
