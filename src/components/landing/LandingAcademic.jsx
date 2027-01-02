'use client';

import React, { useCallback, useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { Footer } from '@/components/layout/Footer';
import { usePageVisibility } from '@/hooks/useReducedMotion';

import HeroSection from './components/HeroSection';
import ConceptFlowchart from '../shared/ConceptFlowchart';

import './map/course-map.css';
import './map/wheel.css';
import './components/journey.css';
import './visualizations/figures.css';
import { journeyPosition } from './components/journeyPosition';
import { topics } from './map/topics';

const ChapterGrid = dynamic(() => import('./components/ChapterGrid'));
const JourneyPath = dynamic(() => import('./components/JourneyPath'));
const CourseStats = dynamic(() => import('./components/CourseStats'));
const FAQSection = dynamic(() => import('./sections/FAQSection'), {
  ssr: false
});
export default function LandingAcademic() {
  const [isDesktop, setIsDesktop] = useState(false);
  const [currentSection, setCurrentSection] = useState(-1);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showNavigation, setShowNavigation] = useState(false);
  const sectionRefs = useRef([]);
  const [fromRail, setFromRail] = useState(null);
  const [cardHover, setCardHover] = useState(null);
  const [cardFocus, setCardFocus] = useState(null);

  const pageVisible = usePageVisibility();
  const scheduleUpdateRef = useRef(() => {});

  useEffect(() => {
    // Skip shortcut measurements when the rail is hidden.
    const desktop = window.matchMedia?.('(min-width: 64rem)');
    const syncWidth = () => setIsDesktop(desktop?.matches ?? true);
    syncWidth();
    if (!desktop) return;
    if (desktop.addEventListener) {
      desktop.addEventListener('change', syncWidth);
      return () => desktop.removeEventListener('change', syncWidth);
    }
    desktop.addListener(syncWidth);
    return () => desktop.removeListener(syncWidth);
  }, []);

  useEffect(() => {
    if (!pageVisible || !isDesktop) return;

    let frameId = null;
    const updateScroll = () => {
      frameId = null;
      const boxes = [];
      sectionRefs.current.forEach((element, index) => {
        if (!element) return;
        const { top, height } = element.getBoundingClientRect();
        boxes.push({ index, top, height });
      });
      const location = journeyPosition(boxes, window.innerHeight / 2, topics.length);
      setShowNavigation(Boolean(location));
      if (location) {
        setScrollProgress(location.progress);
        setCurrentSection(window.scrollY < 50 ? -1 : location.section);
      }
    };

    const scheduleUpdate = () => {
      if (scheduleUpdateRef.current !== scheduleUpdate) return;
      if (frameId === null) frameId = window.requestAnimationFrame(updateScroll);
    };
    scheduleUpdateRef.current = scheduleUpdate;
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleUpdate) : null;
    observer?.observe(document.body);
    scheduleUpdate();

    return () => {
      scheduleUpdateRef.current = () => {};
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      observer?.disconnect();
      if (frameId !== null) window.cancelAnimationFrame(frameId);
    };
  }, [pageVisible, isDesktop]);

  const handleSectionRef = useCallback((index, element) => {
    sectionRefs.current[index] = element;
    scheduleUpdateRef.current();
  }, []);

  return (
    <div className="min-h-screen bg-neutral-900 text-white">
      {isDesktop && showNavigation && (
        <JourneyPath currentSection={cardHover ?? cardFocus ?? currentSection}
          scrollProgress={scrollProgress} onPreview={setFromRail} />
      )}
      <div className="lab-front">
        <div className="lab-width">
          <HeroSection />
          <ConceptFlowchart />
        </div>
      </div>

      <ChapterGrid onSectionRef={handleSectionRef} railPreview={fromRail}
        onCardHover={setCardHover} onCardFocus={setCardFocus} />
      <FAQSection />
      <CourseStats />
      <Footer />
    </div>
  );
}
