'use client';

import React, { useRef, forwardRef, useEffect, useState, useCallback } from 'react';
import { CURRICULUM } from '@/lib/curriculum/manifest';
import ChapterCard from './ChapterCard';
import * as Visualizations from '../visualizations';

const cardDetails = [
  {
    title: "Introduction to Probabilities",
    description: "Master fundamental concepts including sample spaces, events, and probability rules through interactive Venn diagrams and simulations.",
    visualization: Visualizations.Ch1Venn
  },
  {
    title: "Discrete Random Variables",
    description: "Explore probability mass functions, expected values, and variance. Work with binomial, geometric, and Poisson distributions.",
    visualization: Visualizations.Ch2Binomial
  },
  {
    title: "Continuous Random Variables",
    description: "Understand probability density functions, cumulative distributions, and work with normal, exponential, and gamma distributions.",
    visualization: Visualizations.Ch3Normal
  },
  {
    title: "Descriptive Statistics & Sampling",
    description: "Learn data summarization techniques and observe how sample statistics behave through interactive sampling experiments.",
    visualization: Visualizations.Ch4Sampling
  },
  {
    title: "Estimation",
    description: "Master point estimation, construct confidence intervals, and understand the principles of maximum likelihood estimation.",
    visualization: Visualizations.Ch5Confidence
  },
  {
    title: "Hypothesis Testing",
    description: "Build intuition for statistical tests, p-values, significance levels, and power through interactive simulations.",
    visualization: Visualizations.Ch6Hypothesis
  },
  {
    title: "Linear Regression & Correlation",
    description: "Analyze relationships between variables, fit models, and understand residuals through dynamic visualizations.",
    visualization: Visualizations.Ch7Regression
  },
  {
    title: "Advanced Topics",
    description: "Explore multivariate distributions, Bayesian inference, and modern statistical methods.",
    visualization: Visualizations.Ch8Network
  }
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

const ChapterGrid = forwardRef(({ onSectionRef }, ref) => {
  const sectionRefs = useRef([]);
  const containerRef = useRef(null);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  
  // Handle keyboard navigation
  const handleKeyDown = useCallback((e) => {
    if (!containerRef.current) return;
    
    const cards = sectionRefs.current.filter(Boolean);
    if (cards.length === 0) return;
    
    // Get number of columns for grid navigation
    const getColumns = () => {
      const width = window.innerWidth;
      if (width >= 1280) return 3; // xl:grid-cols-3
      if (width >= 1024) return 2; // lg:grid-cols-2
      if (width >= 768) return 2;  // md:grid-cols-2
      return 1;
    };
    
    const columns = getColumns();
    const currentIndex = focusedIndex === -1 ? 0 : focusedIndex;
    let newIndex = currentIndex;
    
    switch (e.key) {
      case 'ArrowRight':
        e.preventDefault();
        newIndex = Math.min(currentIndex + 1, cards.length - 1);
        break;
        
      case 'ArrowLeft':
        e.preventDefault();
        newIndex = Math.max(currentIndex - 1, 0);
        break;
        
      case 'ArrowDown':
        e.preventDefault();
        newIndex = Math.min(currentIndex + columns, cards.length - 1);
        break;
        
      case 'ArrowUp':
        e.preventDefault();
        newIndex = Math.max(currentIndex - columns, 0);
        break;
        
      case 'Home':
        e.preventDefault();
        newIndex = 0;
        break;
        
      case 'End':
        e.preventDefault();
        newIndex = cards.length - 1;
        break;
        
      case 'Enter':
      case ' ':
        e.preventDefault();
        // Click the button inside the focused card
        if (cards[currentIndex]) {
          const link = cards[currentIndex].querySelector('a[href]');
          if (link) link.click();
        }
        break;
        
      case 'Tab':
        // Allow default tab behavior but track focus
        setTimeout(() => {
          const activeElement = document.activeElement;
          const cardIndex = cards.findIndex(card => 
            card.contains(activeElement) || card === activeElement
          );
          if (cardIndex !== -1) {
            setFocusedIndex(cardIndex);
          }
        }, 0);
        return; // Don't prevent default for Tab
        
      default:
        return;
    }
    
    // Update focus
    if (newIndex !== currentIndex && cards[newIndex]) {
      setFocusedIndex(newIndex);
      
      // Focus the card element
      const card = cards[newIndex];
      const focusableElement = card.querySelector('a[href]') || card;
      focusableElement.focus();
      
      // Scroll into view if needed
      card.scrollIntoView({ 
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'center',
        inline: 'center' 
      });
    }
  }, [focusedIndex]);
  
  // Add keyboard event listener
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    
    container.addEventListener('keydown', handleKeyDown);
    
    return () => {
      container.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);
  
  // Handle focus when clicking on a card
  const handleCardFocus = (index) => {
    setFocusedIndex(index);
  };
  
  return (
    <section 
      id="chapters" 
      className="py-20 px-4 lg:pl-32"
      ref={containerRef}
      role="region"
      aria-label="Course chapters"
    >
      <div className="max-w-7xl mx-auto">
        <h2 className="text-3xl font-bold text-center mb-12">
          Course Curriculum
        </h2>
        
        {/* Screen reader instructions */}
        <div className="sr-only" role="status" aria-live="polite">
          Use arrow keys to navigate between chapters. Press Enter or Space to begin a chapter.
        </div>
        
        <div 
          className="grid md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-8"
          role="list"
          aria-label="Chapter grid"
        >
          {chapters.map((chapter, index) => (
            <div
              key={chapter.number}
              ref={el => {
                sectionRefs.current[index] = el;
                if (onSectionRef) onSectionRef(index, el);
              }}
              data-index={index}
              role="listitem"
              onFocus={() => handleCardFocus(index)}
              className={`focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-neutral-900 rounded-xl ${
                focusedIndex === index ? 'ring-2 ring-teal-500 ring-offset-2 ring-offset-neutral-900' : ''
              }`}
              aria-label={`Chapter ${chapter.number}: ${chapter.title}`}
            >
              <ChapterCard
                chapter={chapter}
                index={chapter.number - 1}
                visualization={chapter.visualization}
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
