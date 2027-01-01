'use client';

import { useEffect, useState } from 'react';

// Wait for the first visit, then preserve inputs and typeset work until the profile resets.
export function ModePanel({ active, children }) {
  const [visited, setVisited] = useState(active);
  useEffect(() => {
    if (active) setVisited(true);
  }, [active]);

  if (!visited && !active) return null;
  return <div hidden={!active}>{children}</div>;
}
