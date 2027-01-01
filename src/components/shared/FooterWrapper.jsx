'use client';

import { useSidebar } from '../ui/sidebar';

export function FooterWrapper({ children }) {
  const { isOpen } = useSidebar();
  
  // Leave room for the floating reference sheet on narrow lesson pages.
  return (
    <div className={`min-w-0 max-sm:[&_nav]:grid-cols-[minmax(0,1fr)_5.5rem] max-sm:[&_nav]:pr-20 transition-[margin] duration-200 motion-reduce:transition-none ${isOpen ? 'lg:ml-72' : 'ml-0'}`}>
      {children}
    </div>
  );
}
