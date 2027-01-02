'use client';

import React, { forwardRef } from 'react';
import { CURRICULUM } from '@/lib/curriculum/manifest';
import ChapterCard from './ChapterCard';
import { pictures } from '../visualizations';

const cardDetails = [
  {
    title: "Introduction to Probabilities",
    description: "Count possible outcomes and see how new information changes the chance of an event."
  },
  {
    title: "Discrete Random Variables",
    description: "Find the probability of each possible count and use it to calculate an expected value."
  },
  {
    title: "Continuous Random Variables",
    description: "Read probabilities as areas and compare normal, exponential and gamma distributions."
  },
  {
    title: "Descriptive Statistics & Sampling",
    description: "Compare summaries of the same data and see how estimates vary from sample to sample."
  },
  {
    title: "Estimation",
    description: "Choose a sample size and build a confidence interval for an unknown quantity."
  },
  {
    title: "Hypothesis Testing",
    description: "Calculate a p-value and see how a decision threshold changes the risk of an error."
  },
  {
    title: "Linear Regression & Correlation",
    description: "Fit a line, inspect the residuals and see how a single point can change a prediction."
  },
];

const chapters = CURRICULUM.chapters.filter(chapter => chapter.published).map(({ number, lessons }) => {
  const published = lessons.filter(lesson => lesson.published);
  const primary = published.filter(lesson => lesson.required).length;
  const bonus = published.length - primary;
  return {
    ...cardDetails[number - 1],
    number,
    duration: bonus ? `${primary} sections + ${bonus} bonus` : `${primary} sections`,
  };
});

const ChapterGrid = forwardRef(({ onSectionRef, railPreview, onCardHover, onCardFocus }, ref) => {
  return (
    <section id="chapters" tabIndex={-1} className="lab-chapters" ref={ref} aria-label="Course chapters">
      <div className="lab-width">
        <h2>Course chapters</h2>
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5" role="list" aria-label="Chapter grid">
          {chapters.map((chapter, index) => (
            <div
              key={chapter.number}
              ref={el => { onSectionRef?.(index, el); }}
              data-index={index}
              role="listitem"
              aria-label={`Chapter ${chapter.number}: ${chapter.title}`}
            >
              <ChapterCard
                chapter={chapter}
                index={chapter.number - 1}
                visualization={pictures[chapter.number - 1]}
                preview={railPreview === index}
                onHover={onCardHover}
                onFocusChange={onCardFocus}
                isLocked={false}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});

ChapterGrid.displayName = 'ChapterGrid';

export default React.memo(ChapterGrid);
