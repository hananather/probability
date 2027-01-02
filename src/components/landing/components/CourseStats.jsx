'use client';

import React from 'react';
import { CURRICULUM_METADATA as counts } from '@/lib/curriculum/metadata';
import { useProgress } from '@/hooks/useProgress';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const CourseStats = React.memo(() => {
  const reducedMotion = useReducedMotion();
  const { overallStats } = useProgress();

  const stats = [
    {
      value: String(counts.publishedChapters),
      label: 'Chapters',
      description: `${overallStats?.completedChapters || 0} completed`
    },
    {
      value: String(counts.primaryHubLessons + counts.chapterSixBonusLessons),
      label: 'Learning Modules',
      description: `${counts.primaryHubLessons} primary, ${counts.chapterSixBonusLessons} bonus`
    },
    {
      value: String(counts.engineeringQuizQuestions + counts.alternateQuizQuestions),
      label: 'Chapter Quiz Questions',
      description: `${counts.engineeringQuizQuestions} engineering, ${counts.alternateQuizQuestions} alternate`
    },
    {
      value: String(counts.formulaBuilders),
      label: 'Formula Builders',
      description: 'Build formulas step by step'
    }
  ];

  return (
    <section className="lab-totals" role="region" aria-label="Course statistics">
      <div className="lab-width">
        <h2 className="sr-only">Course statistics</h2>
        <dl>
          {stats.map(stat => (
            <div key={stat.label}>
              <dt>{stat.label}<span className="lab-stat-note">{stat.description}</span></dt>
              <dd>{stat.value}</dd>
            </div>
          ))}
        </dl>

        {/* Overall progress summary */}
        {overallStats && overallStats.totalProgress > 0 && (
          <div className="mt-8 pt-8 border-t border-neutral-800">
            <div className="text-center">
              <p className="text-sm text-neutral-400">
                Overall Course Progress
              </p>
              <div className="flex items-center justify-center mt-2 gap-4">
                <div className="flex-1 max-w-xs">
                  <div className="h-2 bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-teal-500 to-blue-500 transition-all duration-1000"
                      style={{ width: `${overallStats.totalProgress}%`, transitionDuration: reducedMotion ? '0ms' : '1000ms' }}
                    />
                  </div>
                </div>
                <span className="text-lg font-bold text-teal-400">
                  {overallStats.totalProgress}%
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
});

CourseStats.displayName = 'CourseStats';

export default CourseStats;
