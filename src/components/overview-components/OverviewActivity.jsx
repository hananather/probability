'use client';

import { useEffect, useRef, useState } from 'react';

// Reserve space for the plots so a link to a later heading still lands there.
// Once mounted, keep each experiment alive when the student scrolls away.
export default function OverviewActivity({ title, space, children }) {
  const region = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (ready) return;
    if (typeof IntersectionObserver === 'undefined') {
      setReady(true);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        if (region.current?.contains(document.activeElement)) region.current.focus({ preventScroll: true });
        setReady(true);
      }
    }, { rootMargin: '800px 0px' });
    observer.observe(region.current);
    return () => observer.disconnect();
  }, [ready]);

  function show() {
    region.current.focus({ preventScroll: true });
    setReady(true);
  }

  return (
    <div ref={region} tabIndex={-1} role="group" aria-label={title} className={ready ? '' : space}>
      {ready ? children : (
        <button type="button" className="min-h-11 text-teal-300 underline underline-offset-4" onClick={show}>
          Load {title}
        </button>
      )}
    </div>
  );
}
