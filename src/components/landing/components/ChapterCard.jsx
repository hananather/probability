'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle, Lock } from 'lucide-react';
import Link from 'next/link';
import { useChapterProgress } from '@/hooks/useProgress';
import ErrorBoundary from '@/components/shared/ErrorBoundary';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { chapterColors } from '../chapterColors';

function lastVisit(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' });
}

function ChapterCard({ chapter, index, visualization: Visualization, isLocked = false, preview = false, onHover, onFocusChange }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [nearby, setNearby] = useState(false);
  const reducedMotion = useReducedMotion();
  const picture = useRef(null);
  const {
    chapterProgress, isCompleted, isInProgress, isNotStarted, progressPercentage, start, loading,
  } = useChapterProgress(`chapter-${index + 1}`);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      setNearby(true);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setNearby(true);
        observer.disconnect();
      }
    }, { rootMargin: '180px 0px' });
    observer.observe(picture.current);
    return () => observer.disconnect();
  }, []);

  const active = focused || hovered || preview;
  const animate = active && !isLocked && !reducedMotion;
  const hasProgress = !loading && (isInProgress || isCompleted || progressPercentage > 0);
  const last = hasProgress && lastVisit(chapterProgress.lastVisited);
  const action = isLocked ? 'Unlock Required' : isCompleted ? 'Review Chapter' :
    isInProgress ? 'Continue Learning' : 'Begin Learning';
  const CardLink = isLocked ? 'div' : Link;
  return (
    <CardLink
      {...(isLocked ? { 'aria-disabled': true } : { href: `/chapter${index + 1}`, prefetch: false })}
      aria-label={`${action}: Chapter ${index + 1}, ${chapter.title}`}
      className="lab-card" style={{ '--chapter': chapterColors[index] }} data-active={animate || undefined} data-preview={preview || undefined}
      onClick={() => {
        if (!isLocked && isNotStarted) start().catch(() => {});
      }}
      onMouseEnter={() => { setHovered(true); onHover?.(index); }}
      onMouseLeave={() => { setHovered(false); onHover?.(null); }}
      onFocus={() => { setFocused(true); onFocusChange?.(index); }}
      onBlur={() => { setFocused(false); onFocusChange?.(null); }}
    >
      <div className="chapter-id"><span>Chapter {index + 1}</span><span>{chapter.duration}</span></div>
      <h3>{chapter.title}</h3>
      <div className="chapter-picture" ref={picture} aria-hidden="true">
        {(nearby || active) && (
          <ErrorBoundary fallbackType="visualization">
            <Visualization isActive={animate} />
          </ErrorBoundary>
        )}
      </div>
      <p>{chapter.description}</p>
      {hasProgress && (
        <div className="chapter-progress">
          <span>{isCompleted ? 'Completed' : `${progressPercentage}% complete`}</span>
          {last && <span>Last visit {last}</span>}
          <progress aria-label="Chapter progress" max={100} value={progressPercentage} />
        </div>
      )}
      <div className="chapter-go">
        <span>{action}</span>
        {isLocked ? <Lock size={16} /> : isCompleted ? <CheckCircle size={17} /> : <ArrowRight size={17} />}
      </div>
    </CardLink>
  );
}

export default memo(ChapterCard);
