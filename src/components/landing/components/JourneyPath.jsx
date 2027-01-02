'use client';

import { memo, useId, useState, useEffect } from 'react';
import Link from 'next/link';
import { usePageVisibility, useReducedMotion } from '@/hooks/useReducedMotion';
import { chapterColors } from '../chapterColors';
import { topics } from '../map/topics';

const offsets = [50, 36, 64, 36, 64, 36, 50];
const points = offsets.map((x, i) => ({ x, y: 30 + 60 * i }));
const trail = points.map(({ x, y }, i) => !i ? `M${x} ${y}` :
  `C${points[i - 1].x} ${y - 30} ${x} ${y - 30} ${x} ${y}`).join(' ');

function JourneyPath({ currentSection, scrollProgress = 0, onPreview }) {
  const id = 'trail' + useId().replace(/:/g, '');
  const [hovered, setHovered] = useState(null);
  const [focused, setFocused] = useState(null);
  const reduced = useReducedMotion();
  const visible = usePageVisibility();
  const preview = hovered ?? focused;
  const active = preview ?? currentSection;
  const progress = Math.max(0, Math.min(1, scrollProgress));

  useEffect(() => { onPreview?.(preview); }, [onPreview, preview]);
  useEffect(() => () => onPreview?.(null), [onPreview]);

  return (
    <nav className="chapter-rail" aria-label="Chapter shortcuts">
      <svg className="rail-trail" viewBox="0 0 100 420" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="30" x2="0" y2="390">
            {chapterColors.map((color, i) => <stop key={color} offset={i / (points.length - 1)} stopColor={color} />)}
          </linearGradient>
        </defs>
        <path d={trail} stroke="#525e5a" strokeWidth="1.6" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
        <path d={trail} className="progress-path" stroke={`url(#${id})`} strokeWidth="2.1" strokeLinecap="round"
          pathLength="1" strokeDasharray="1" strokeDashoffset={1 - progress} opacity={progress ? .8 : 0}
          vectorEffect="non-scaling-stroke" />
      </svg>
      {topics.map(({ short, title }, i) => {
        const here = i === active;
        const exploring = i === preview;
        const color = chapterColors[i];
        const filled = currentSection >= 0 && progress >= i / (topics.length - 1);
        return (
          <Link key={short} href={`/chapter${i + 1}`} aria-label={`Chapter ${i + 1}: ${title}`}
            aria-current={i === currentSection ? 'location' : undefined}
            className="rail-stop" style={{ '--hue': color, '--x': points[i].x + '%' }}
            data-highlight={here || undefined} data-preview={exploring || undefined}
            prefetch={false}
            onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}
            onMouseMove={() => { if (hovered !== i && focused !== i) setHovered(i); }}
            onFocus={() => { setHovered(null); setFocused(i); }} onBlur={() => setFocused(null)}>
            <svg className="rail-marker" viewBox="-18 -18 36 36" aria-hidden="true">
              {here && !reduced && visible && (
                <circle className="probability-journey-pulse" r="12" fill="none" stroke={color} strokeWidth="1.3" />
              )}
              <circle className="milestone-circle" r={exploring ? 10 : here ? 9 : 8}
                fill={filled ? color : '#18181b'} stroke={color} strokeWidth="1.25" />
              <text textAnchor="middle" y="3.3" fill={filled ? '#101b1b' : color}>{i + 1}</text>
            </svg>
            {exploring && (
              <span className="rail-name" aria-hidden="true">
                <span className="sr-only">Chapter {i + 1}</span>{short}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export default memo(JourneyPath);
