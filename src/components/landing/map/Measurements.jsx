import { useCallback, useId, useRef, useState } from 'react';
import { readingModel } from './models';
import { useMovement } from '@/hooks/useLabMotion';

const questions = {
  3: {
    title: 'How close will one reading be?',
    description: 'Assume measurement errors follow a normal distribution with mean zero and standard deviation 4 mm.',
    label: 'Tolerance', steps: [1, 2, 4, 8], initial: 4,
  },
  5: {
    title: 'How much does averaging help?',
    description: 'Assume independent normal errors with mean zero and standard deviation 4 mm. How many readings give the average a 95% chance of being within 1 mm of the true length?',
    label: 'Readings per average', steps: [1, 4, 16, 64], initial: 16,
  },
  6: {
    title: 'How surprising is this result?',
    description: 'If the instrument is calibrated, the average of 16 readings follows a normal distribution with mean 50 mm and standard error 1 mm.',
    label: 'Observed average', steps: [0.5, 1, 2, 3], initial: 2,
  },
};

// Both axes stay fixed while changing the sample size. Every curve encloses
// the same total area. The clipping region alone identifies the event.
const curve = Array.from({ length: 281 }, (_, i) => {
  const z = (i - 140) / 20;
  return `${i ? 'L' : 'M'}${z} ${(-Math.exp(-0.5 * z * z)).toFixed(6)}`;
}).join(' ');
const bell = (spread, unit, scale) => `translate(275 240) scale(${unit * spread} ${scale / spread})`;
function band(width, tails) {
  const low = 275 - width, high = 275 + width;
  return tails ? `M20 0H${low}V245H20Z M${high} 0H530V245H${high}Z`
    : `M${low} 0H${high}V245H${low}Z`;
}

function NormalPlot({ chapter, spread, limit, motion }) {
  const id = 'curve' + useId().replace(/:/g, '');
  const tails = chapter === 6;
  const unit = tails ? 60 : 20;
  const scale = chapter === 5 ? 105 : tails ? 177 : 708;
  const ticks = tails ? [-4, -2, 0, 2, 4] : [-12, -8, -4, 0, 4, 8, 12];
  const area = useRef(null), boundary = useRef(null), shape = useRef(null);
  const now = useRef({ spread, limit });
  const start = useRef(null);
  const draw = useCallback((t, api) => {
    if (t === 0) start.current = now.current;
    const sd = api ? api.glide(t, start.current.spread, spread) : spread;
    const edge = api ? api.glide(t, start.current.limit, limit) : limit;
    shape.current.setAttribute('transform', bell(sd, unit, scale));
    area.current.setAttribute('d', band(edge * unit, tails));
    boundary.current.setAttribute('transform', `translate(275 0) scale(${edge * unit} 1)`);
    now.current = { spread: sd, limit: edge };
  }, [spread, limit, unit, scale, tails]);
  useMovement(motion, 360, draw);
  return (
    <svg viewBox="0 0 550 316" className="cm-plot" aria-hidden="true">
      <defs>
        <clipPath id={id + 'box'}><rect x="20" y="0" width="510" height="240" /></clipPath>
        <clipPath id={id + 'area'}><path ref={area} d={band(limit * unit, tails)} /></clipPath>
        <pattern id={id + 'hatch'} width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.15" fill="var(--accent)" />
        </pattern>
        <path id={id} ref={shape} d={curve} transform={bell(spread, unit, scale)} vectorEffect="non-scaling-stroke" />
      </defs>
      <g clipPath={`url(#${id}box)`}>
        <path d="M275 32V240" stroke="#696c6a" strokeDasharray="4 5" />
        <use href={`#${id}`} fill="#999e9b" fillOpacity=".1" stroke="#e4e7df" strokeWidth="2" />
        <g clipPath={`url(#${id}area)`}>
          <use href={`#${id}`} fill="var(--accent)" fillOpacity=".33" />
          <use href={`#${id}`} fill={`url(#${id}hatch)`} stroke="var(--accent)" strokeWidth="2" />
        </g>
        <path ref={boundary} transform={`translate(275 0) scale(${limit * unit} 1)`}
          vectorEffect="non-scaling-stroke" d="M-1 32V240 M1 32V240" stroke="var(--accent)" strokeDasharray="3 5" />
        {chapter === 5 && spread !== 4 && <path d={curve} transform={bell(4, unit, scale)} fill="none"
          stroke="#ababab" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />}
      </g>
      <path d="M20 241H530" stroke="#9a9f9c" />
      {Array.from({ length: 49 }, (_, i) => <path key={i} stroke="#9a9f9c"
        d={`M${35 + 10 * i} 241v${i % (tails ? 6 : 4) ? 4 : 9}`} />)}
      {ticks.map(value => <text x={275 + value * unit} y="274" textAnchor="middle" key={value}>
        {tails ? 50 + value : value}
      </text>)}
      <text x="275" y="312" textAnchor="middle">{tails ? 'Average reading (mm)' : chapter === 5 ? 'Error of the average (mm)' : 'Reading error (mm)'}</text>
    </svg>
  );
}

function explanation(n) {
  if (n === 1) return 'One reading has a standard deviation of 4 mm. What happens if you average four?';
  if (n === 62) return '62 is the smallest sample that reaches 95%. Compare it with 61 readings.';
  if (n > 62) return 'This clears 95%. How few readings can you use and still reach the target?';
  return 'The dashed curve shows one reading. Quadrupling the sample size halves the standard error.';
}

export default function Measurements({ chapter, motion }) {
  const { title, description, steps, initial, label } = questions[chapter];
  const [value, setValue] = useState(initial);
  const [animate, setAnimate] = useState(false);
  const { chance, limit, spread } = readingModel(chapter, value);
  const tails = chapter === 6;
  const averaging = chapter === 5;
  const precision = Number(spread.toFixed(2));
  const relation = precision === spread ? '=' : '≈';
  const centralLabel = `Within ${limit / spread} standard deviation${limit === spread ? '' : 's'}`;
  return (
    <div className="cm-demo">
      <div className="cm-story">
        <h2>{title}</h2>
        <p>{description}</p>
        <div className="cm-controls">
          <div className="cm-label">{label} {averaging && <b>{value}</b>}</div>
          {averaging && <input type="range" min={1} max={64} value={value} style={{ '--fill': `${(value - 1) / 63 * 100}%` }} aria-label={label}
            onChange={e => { setAnimate(false); setValue(Number(e.target.value)); }} />}
          <div className="cm-options" role="group" aria-label={label}>
            {steps.map(step => <button key={step} aria-pressed={value === step} type="button"
              onClick={() => { setAnimate(true); setValue(step); }}>{tails ? `${50 + step} mm` : averaging ? step : `±${step} mm`}</button>)}
          </div>
        </div>
        <output className="cm-answer" aria-live="polite" aria-atomic="true">
          <b>{(100 * chance).toFixed(2)}%</b>{' '}
          <span>{tails ? `chance of an average at least ${limit} mm from 50 mm, in either direction.` :
            `chance the ${averaging ? 'average' : 'reading'} is within ${limit} mm of the true length.`}</span>
        </output>
      </div>
      <div className="cm-figure">
        <div className="cm-summary">{averaging ? `Standard error = 4 / √${value} ${relation} ${precision} mm` :
          tails ? `Two-sided p-value ≈ ${chance.toFixed(4)}` : centralLabel}</div>
        <NormalPlot chapter={chapter} spread={spread} limit={limit} motion={animate && motion} />
        <p className="cm-note">{tails ? `Both tails count. The average could be ${50 - limit} mm or less, or ${50 + limit} mm or more.` :
          averaging ? explanation(value) :
            'The shaded area gives the chance of landing inside the tolerance.'}</p>
      </div>
    </div>
  );
}
