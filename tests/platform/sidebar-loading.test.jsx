import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AppSidebar } from '@/components/shared/AppSidebar';

vi.mock('next/navigation', () => ({
  usePathname: () => '/chapter3/introduction', useSearchParams: () => new URLSearchParams(),
}));
vi.mock('next/link', () => ({
  default: ({ prefetch, ...props }) => <a {...props} data-prepare={String(prefetch !== false)} />,
}));
vi.mock('@/components/ui/sidebar', () => ({
  Sidebar: ({ children }) => <aside>{children}</aside>,
  SidebarContent: ({ children }) => <div>{children}</div>,
}));

afterEach(() => vi.useRealTimers());

it('warms only destinations the student focuses or pauses over', () => {
  vi.useFakeTimers();
  const { container, unmount } = render(<AppSidebar />);
  const prepared = () => [...container.querySelectorAll('a[data-prepare="true"]')].map(a => a.getAttribute('href'));
  const home = screen.getByRole('link', { name: 'Course Overview' });
  const lesson = container.querySelector('a[href="/chapter3"]');
  expect(screen.getAllByRole('link').length).toBeGreaterThan(7);
  expect(prepared()).toEqual([]);
  fireEvent.mouseEnter(home);
  fireEvent.mouseLeave(home);
  act(() => vi.advanceTimersByTime(200));
  expect(prepared()).toEqual([]);
  fireEvent.mouseEnter(lesson);
  act(() => vi.advanceTimersByTime(200));
  expect(prepared()).toEqual(['/chapter3']);
  fireEvent.focus(home);
  expect(prepared()).toContain('/');
  fireEvent.mouseEnter(container.querySelector('a[href="/chapter1"]'));
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
