'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FileText, ListChecks, UserRound } from 'lucide-react';

import { getAuthConfig } from '@/lib/auth/config';
import { useProgress } from '@/hooks/useProgress';
import { Button } from '../ui/button';
import { SidebarTrigger } from '../ui/sidebar';

export function Header() {
  const { overallStats, loading, account, signingOut } = useProgress();
  const pathname = usePathname();
  const progress = {
    completed: overallStats.completedChapters,
    total: overallStats.totalChapters,
    percentage: Math.round(overallStats.completedChapters / overallStats.totalChapters * 100),
  };

  // Don't show header on landing page
  if (pathname === '/') {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-neutral-800 bg-neutral-900/95 backdrop-blur supports-[backdrop-filter]:bg-neutral-900/75">
      <div className="container relative mx-auto px-2 min-[420px]:px-4">
        <div className="flex h-16 items-center gap-1 min-[360px]:gap-2 min-[420px]:gap-3 sm:gap-4">
          <SidebarTrigger />
          {/* Logo */}
          <Link href="/" prefetch={false} className="flex min-w-0 flex-1 items-center gap-1 min-[360px]:gap-2">
            <span aria-hidden="true" className="h-5 w-5 shrink-0 min-[360px]:h-6 min-[360px]:w-6 bg-[url('/probability.svg')] bg-contain bg-no-repeat sm:h-7 sm:w-7" />
            <span className="truncate text-sm font-bold text-white min-[360px]:text-base sm:text-xl">Probability Lab</span>
          </Link>

          <div className="flex shrink-0 items-center gap-1 min-[360px]:gap-2 sm:gap-4">
            <div id="lesson-reference" className="empty:hidden" />
            {/* Progress Indicator */}
            {!loading && (
              <Link href="/progress" aria-label="View your learning progress" className="hidden lg:flex items-center space-x-2 rounded text-sm text-neutral-400 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400">
                <span>Progress:</span>
                <div className="w-24 h-2 bg-neutral-700 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-teal-400 rounded-full transition-[width] duration-300"
                    style={{ width: `${progress.percentage}%` }} 
                  />
                </div>
                <span>{progress.completed}/{progress.total}</span>
              </Link>
            )}

            {getAuthConfig().available ? (
              <Button asChild variant="neutral" size="sm" className="h-10 w-10 px-0 sm:h-8 sm:w-auto sm:px-3">
                <Link href={account || signingOut ? '/progress' : '/auth/sign-in'} aria-label={account || signingOut ? 'View account and progress' : 'Sign in with email'}>
                  <UserRound className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{account || signingOut ? 'Account' : 'Sign in'}</span>
                </Link>
              </Button>
            ) : (
              <Button asChild variant="neutral" size="sm" className="h-10 w-10 px-0 sm:h-8 sm:w-auto sm:px-3 lg:hidden">
                <Link href="/progress" aria-label="Progress">
                  <ListChecks className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Progress</span>
                </Link>
              </Button>
            )}

            <Button asChild variant="neutral" size="sm" className="h-10 w-10 px-0 sm:h-8 sm:w-auto sm:px-3">
              <Link href="/resources" aria-label="Resources">
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Resources</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
