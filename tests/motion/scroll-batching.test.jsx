import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LandingAcademic from '@/components/landing/LandingAcademic';
import { installMotionEnvironment, installObserverMock } from './environment';

vi.mock('@/components/layout/Footer', () => ({ Footer: () => null }));
vi.mock('next/dynamic', () => ({
  default: () => function DynamicStub({ currentSection, scrollProgress, onSectionRef }) {
    const sectionRef = React.useRef(null);
    React.useEffect(() => {
      if (!onSectionRef) return;
      onSectionRef(2, sectionRef.current);
      return () => onSectionRef(2, null);
    }, [onSectionRef]);

    if (onSectionRef) return <section ref={sectionRef} data-section="2" />;
    if (currentSection !== undefined) {
      return <output data-testid="journey-state" data-section={currentSection} data-progress={scrollProgress} />;
    }
    return null;
  }
}));

describe('landing scroll updates', () => {
  let environment;
  let desktop;
  let observers;
  let scrollTop;
  beforeEach(() => {
    environment = installMotionEnvironment();
    desktop = Object.assign(new EventTarget(), { matches: true });
    window.matchMedia.mockImplementation(query => query === '(min-width: 64rem)' ? desktop : environment.media);
    observers = installObserverMock('ResizeObserver');
    scrollTop = 0;
    vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scrollTop);
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(1000);
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(2000);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => ({ top: 500 - scrollTop, height: 800 }));
  });
  afterEach(() => { environment.restore(); });

  it('skips journey measurements while the shortcuts are hidden and resyncs after switching widths', () => {
    desktop.matches = false;
    const addListener = vi.spyOn(window, 'addEventListener');
    const removeMediaListener = vi.spyOn(desktop, 'removeEventListener');
    const { unmount } = render(<LandingAcademic />);
    expect(addListener).not.toHaveBeenCalledWith('scroll', expect.any(Function), expect.anything());
    expect(observers).toHaveLength(0);
    scrollTop = 400;
    fireEvent.scroll(window);
    fireEvent.resize(window);
    expect(environment.requestFrame).not.toHaveBeenCalled();

    const changeWidth = matches => act(() => {
      desktop.matches = matches;
      desktop.dispatchEvent(new Event('change'));
    });
    changeWidth(true);
    expect(environment.frames.size).toBe(1);
    act(() => environment.flushFrames(0));
    expect(Number(screen.getByTestId('journey-state').dataset.progress)).toBeCloseTo(2 / 6);

    fireEvent.scroll(window);
    expect(environment.frames.size).toBe(1);
    changeWidth(false);
    expect(observers[0].disconnect).toHaveBeenCalledOnce();
    expect(environment.frames.size).toBe(0);
    scrollTop = 700;
    fireEvent.scroll(window);
    fireEvent.resize(window);
    observers[0].callback();
    expect(environment.frames.size).toBe(0);

    changeWidth(true);
    act(() => environment.flushFrames(16));
    expect(Number(screen.getByTestId('journey-state').dataset.progress)).toBeCloseTo(2.375 / 6);
    unmount();
    expect(removeMediaListener).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('coalesces events into one frame and keeps chapter IDs when sections load out of order', () => {
    const addListener = vi.spyOn(window, 'addEventListener');
    render(<LandingAcademic />);
    expect(addListener).toHaveBeenCalledWith('scroll', expect.any(Function), { passive: true });
    expect(environment.frames.size).toBe(1);
    act(() => environment.flushFrames(0));
    expect(screen.getByTestId('journey-state')).toHaveAttribute('data-section', '-1');

    scrollTop = 500;
    for (let i = 0; i < 30; i++) fireEvent.scroll(window);
    expect(environment.frames.size).toBe(1);
    expect(environment.requestFrame).toHaveBeenCalledTimes(2);
    act(() => environment.flushFrames(16));
    expect(screen.getByTestId('journey-state')).toHaveAttribute('data-section', '2');
    expect(Number(screen.getByTestId('journey-state').dataset.progress)).toBeCloseTo(2.125 / 6);
    expect(environment.frames.size).toBe(0);
  });

  it('cancels pending work while hidden and removes listeners and observers on unmount', () => {
    const removeListener = vi.spyOn(window, 'removeEventListener');
    const { unmount } = render(<LandingAcademic />);
    expect(environment.frames.size).toBe(1);
    act(() => environment.setVisible(false));
    expect(environment.frames.size).toBe(0);
    expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
    fireEvent.scroll(window);
    expect(environment.frames.size).toBe(0);
    act(() => environment.setVisible(true));
    expect(environment.frames.size).toBe(1);
    unmount();
    expect(environment.frames.size).toBe(0);
    expect(observers[1].disconnect).toHaveBeenCalledTimes(1);
    expect(removeListener).toHaveBeenCalledWith('scroll', expect.any(Function));
    expect(removeListener).toHaveBeenCalledWith('resize', expect.any(Function));
  });
});
