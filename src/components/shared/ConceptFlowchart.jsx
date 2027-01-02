'use client';

import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { ArrowRight, Play, X } from 'lucide-react';
import { CURRICULUM } from '@/lib/curriculum/manifest';
import { chapterColors } from '../landing/chapterColors';
import { topics } from '../landing/map/topics';
import { useLabMotion } from '@/hooks/useLabMotion';
import CourseWheel from '../landing/map/CourseWheel';
import ChanceAndEvidence from '../landing/map/ChanceAndEvidence';
import { pictures } from '../landing/visualizations';

const Example = dynamic(() => import('../landing/map/Example'), {
  loading: () => <p role="status">Loading example…</p>,
});
const chapters = CURRICULUM.chapters.filter(chapter => chapter.published);

function ExampleDialog({ number, motion, close }) {
  const dialog = useRef(null);
  function dismiss() {
    dialog.current.close();
    close();
  }
  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog className="course-example" ref={dialog} aria-labelledby="example-title"
      onCancel={event => { event.preventDefault(); dismiss(); }}
      onClick={event => { if (event.target === event.currentTarget) dismiss(); }}>
      <div>
        <div className="example-title">
          <span id="example-title">Chapter {number} · {topics[number - 1].title}</span>
          <button type="button" aria-label="Close example" onClick={dismiss}><X size={19} /></button>
        </div>
        <Example number={number} motion={motion} />
      </div>
    </dialog>
  );
}

function ChapterIdea({ number, motion }) {
  const { title, question, explanation } = topics[number - 1];
  const Figure = pictures[number - 1];
  return (
    <div className="course-idea chapter-idea">
      <span className="idea-title">{`0${number}  /  ${title}`}</span>
      <h2>{question}</h2>
      <p>{explanation}</p>
      <div className="chapter-picture" data-active={motion || undefined} aria-hidden="true">
        <Figure isActive={motion} />
      </div>
    </div>
  );
}

function ConceptFlowchart() {
  const [selected, setSelected] = useState(0);
  const [preview, setPreview] = useState(null);
  const [example, setExample] = useState(null);
  const motion = useLabMotion();
  const active = preview ?? selected;
  const current = active || 1;
  const exampleTrigger = useRef(null);
  const primary = useRef(null);
  const pending = useRef(null);
  const rollButton = useRef(null);
  const follow = useRef(null);
  const pointer = useRef(null);

  function cancel() {
    clearTimeout(pending.current);
    pointer.current = null;
  }
  useEffect(() => () => clearTimeout(pending.current), []);
  useLayoutEffect(() => {
    if (follow.current) {
      const target = follow.current;
      follow.current = null;
      target.current?.focus();
    }
  });
  function select(n, keyboard = false) {
    cancel();
    setSelected(n);
    setPreview(null);
    if (keyboard) {
      const target = n === 0 ? rollButton : primary;
      if (active === n) target.current?.focus();
      else follow.current = target;
    }
  }
  function onFocus(id) {
    cancel();
    if (!selected) setPreview(id);
  }
  function onPreview(id, event) {
    if (event.pointerType === 'touch' || event.buttons || example !== null || active === id) return;
    const { clientX: x, clientY: y } = event;
    const prev = pointer.current;
    if (prev && prev.id === id && Math.hypot(prev.x - x, prev.y - y) < 4) return;
    cancel();
    pointer.current = { id, x, y };
    // Settle on a chapter before changing the destination. This keeps the
    // link stable when travelling across other nodes on the way to it.
    pending.current = setTimeout(() => {
      const inUse = [primary, exampleTrigger, rollButton].some(ref => ref.current?.matches(':focus-visible'));
      if (!inUse) setPreview(id);
    }, active ? 115 : 55);
  }
  function openExample() {
    select(active);
    setExample(active);
  }
  function closeExample() {
    setExample(null);
    exampleTrigger.current?.focus({ preventScroll: true });
  }
  return (
    <section className="cm" aria-label="Interactive course map"
      onPointerLeave={e => {
        cancel();
        if (!e.currentTarget.contains(document.activeElement) || !document.activeElement.matches(':focus-visible')) setPreview(null);
      }}
      onBlur={e => {
        // Hiding a focused die during a pointer preview can fire a blur with
        // no destination. Only reset when focus moves outside the map.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setPreview(null);
      }}
      onKeyDown={e => {
        cancel();
        if (e.key === 'Escape' && example === null) {
          select(0);
          e.currentTarget.querySelector('.wheel-hub').focus({ preventScroll: true });
        }
      }}>
      <CourseWheel active={active} preview={onPreview} select={select} focus={onFocus} cancel={cancel} />
      <div id="course-preview" onFocus={cancel} onPointerEnter={cancel} style={{ '--chapter': chapterColors[current - 1] }}>
        <div hidden={active !== 0}>
          <ChanceAndEvidence rollButton={rollButton} motion={motion && !active} />
        </div>
        {active > 0 && <ChapterIdea key={active} number={active} motion={motion} />}
        <div className="course-actions">
          <Link ref={primary} prefetch={false} href={chapters[current - 1].route} className="cm-open">
            {active ? `Open chapter ${active}` : 'Begin with probability'} <ArrowRight size={17} aria-hidden="true" />
          </Link>
          {active > 0 && (
            <button ref={exampleTrigger} type="button" className="example-open" aria-haspopup="dialog" onClick={openExample}>
              <Play aria-hidden="true" size={14} /> Try an example
            </button>
          )}
        </div>
      </div>
      {example !== null && <ExampleDialog number={example} close={closeExample} motion={motion} />}
    </section>
  );
}

export default memo(ConceptFlowchart);
