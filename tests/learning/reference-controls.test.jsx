import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { QuickReferenceCard } from '@/components/ui/patterns/QuickReferenceCard';

it('names floating reference controls and restores focus after Escape or close', () => {
  render(<QuickReferenceCard title="Probability reference" sections={[{ title: 'Events', description: 'Event notes' }]} />);
  const toggle = screen.getByRole('button', { name: 'Toggle Probability reference' });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(toggle);
  const panel = screen.getByRole('region', { name: 'Probability reference' });
  expect(toggle.getAttribute('aria-controls')).toBe(panel.id);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const close = screen.getByRole('button', { name: 'Close Probability reference' });
  close.focus();
  fireEvent.keyDown(close, { key: 'Escape' });
  expect(screen.queryByRole('region', { name: 'Probability reference' })).not.toBeInTheDocument();
  expect(toggle).toHaveFocus();
  fireEvent.click(toggle);
  fireEvent.click(screen.getByRole('button', { name: 'Close Probability reference' }));
  expect(toggle).toHaveFocus();
});

it('places a lesson reference in the header, dismisses it outside and leaves no stale control', () => {
  function Lesson({ show }) {
    return (
      <>
        <header><div id="lesson-reference" /></header>
        <main>
          {show && <QuickReferenceCard title="Chapter guide" sections={[{ title: 'Mean', description: 'Average the observations.' }]} />}
          <button>Continue reading</button>
        </main>
      </>
    );
  }
  const { rerender } = render(<Lesson show />);
  const toggle = screen.getByRole('button', { name: 'Toggle Chapter guide' });
  expect(screen.getByRole('banner')).toContainElement(toggle);
  expect(screen.getByRole('main')).not.toContainElement(toggle);
  fireEvent.click(toggle);
  const panel = screen.getByRole('region', { name: 'Chapter guide' });
  expect(panel).toHaveTextContent('Average the observations.');
  expect(screen.getByRole('banner')).toContainElement(panel);
  fireEvent.keyDown(panel, { key: 'Escape' });
  expect(toggle).toHaveFocus();
  fireEvent.click(toggle);
  const outside = screen.getByRole('button', { name: 'Continue reading' });
  fireEvent.pointerDown(outside);
  expect(panel).not.toBeInTheDocument();
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(toggle);
  fireEvent.focusIn(outside);
  expect(screen.queryByRole('region', { name: 'Chapter guide' })).toBeNull();
  fireEvent.click(toggle);
  rerender(<Lesson show={false} />);
  expect(screen.getByRole('banner')).not.toContainElement(toggle);
  expect(screen.queryByRole('region', { name: 'Chapter guide' })).toBeNull();
});

it('keeps the lesson-specific reference inline alongside a chapter reference', () => {
  render(<>
    <header><div id="lesson-reference" /></header>
    <main>
      <QuickReferenceCard title="Complete chapter reference" />
      <QuickReferenceCard title="Intervals" mode="inline" sections={[{ title: 'Estimation notes' }]} />
    </main>
  </>);
  const local = screen.getByRole('button', { name: 'Intervals' });
  expect(screen.getByRole('main')).toContainElement(local);
  fireEvent.click(local);
  expect(screen.getByText('Estimation notes')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Toggle Complete chapter reference' })).toHaveAttribute('aria-expanded', 'false');
});
