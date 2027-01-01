'use client';

import { useEffect, useState } from 'react';

export function useChartWidth(ref, active) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!active) {
      setWidth(0);
      return;
    }
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const nextWidth = Math.max(0, Math.floor(element.getBoundingClientRect().width));
      setWidth(previous => previous === nextWidth ? previous : nextWidth);
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [ref, active]);
  return active ? width : 0;
}
