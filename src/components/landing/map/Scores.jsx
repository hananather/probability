import { useCallback, useRef, useState } from 'react';
import { scoresModel } from './models';
import { useMovement } from '@/hooks/useLabMotion';

const x = index => 86 + (index - 1) * 103;
const y = score => 257 - score * 2.16;
const line = ({ slope, intercept }) => `M86 ${y(intercept + slope)} L498 ${y(intercept + 5 * slope)}`;
const bars = value => `M86 ${y(value)}V257`;
const horizontal = value => `M50 ${y(value)}H530`;

function ScorePlot({ score, fit, motion }) {
  const model = scoresModel(score);
  const point = useRef(null), fitted = useRef(null), median = useRef(null), stem = useRef(null);
  const current = useRef(score), start = useRef(score);
  const draw = useCallback((t, api) => {
    if (t === 0) start.current = current.current;
    const value = api ? api.glide(t, start.current, score) : score;
    const state = scoresModel(value);
    point.current.setAttribute('transform', `translate(498 ${y(value)})`);
    fitted.current.setAttribute('d', fit ? line(state) : horizontal(state.mean));
    if (!fit) {
      median.current.setAttribute('d', horizontal(state.median));
      stem.current.setAttribute('d', bars(value));
    }
    current.current = value;
  }, [score, fit]);
  useMovement(motion, 200, draw);
  return (
    <svg className="cm-plot" viewBox="0 0 550 318" aria-hidden="true">
      <text x="50" y="18">Quiz score</text>
      {[0, 25, 50, 75, 100].map(v => <g key={v}>
        <path d={horizontal(v)} stroke="#3d4141" />
        <text textAnchor="end" x="40" y={y(v) + 5}>{v}</text>
      </g>)}
      {!fit && model.points.map(({ x: i, y: v }) =>
        <path key={i} ref={i === 5 ? stem : undefined} d={bars(v)} transform={`translate(${x(i) - 86} 0)`}
          strokeWidth="24" stroke={i === 5 ? 'var(--accent)' : '#bcc6c1'} opacity=".24" />)}
      <path ref={fitted} d={fit ? line(model) : horizontal(model.mean)} stroke="var(--accent)" strokeWidth="2.5" />
      {!fit && <path ref={median} d={horizontal(model.median)} stroke="#fdce81" strokeDasharray="6 5" strokeWidth="2.5" />}
      {model.points.map(({ x: i, y: v }) => (
        <g key={i}>
          <g ref={i === 5 ? point : undefined} transform={`translate(${x(i)} ${y(v)})`}>
            {i === 5 && <circle r="15" fill="none" stroke="var(--accent)" strokeWidth="1.3" />}
            <circle r="9" fill={i === 5 ? 'var(--accent)' : '#efece0'} stroke="#141616" strokeWidth="2" />
            <text textAnchor="middle" className="cm-score-value" y={v > 90 || (i === 1 && !fit) ? 35 : -22}>{v}</text>
          </g>
          <text x={x(i)} y="281" textAnchor="middle">{fit ? i : 'ABCDE'[i - 1]}</text>
        </g>
      ))}
      <text x="292" y="314" textAnchor="middle">{fit ? 'Practice sets completed' : 'Student'}</text>
    </svg>
  );
}

export default function Scores({ fit, motion }) {
  const [score, setScore] = useState(95);
  const [animate, setAnimate] = useState(false);
  const { points, slope, r2, mean, median } = scoresModel(score);
  return (
    <div className="cm-demo">
      <div className="cm-story">
        <h2>{fit ? 'Can one point turn the line around?' : 'Which moves more, the mean or the median?'}</h2>
        <p>{fit ? 'Each point is a student. Change the quiz score of the student who finished five practice sets.' :
          'Five students take a quiz out of 100. How far can the last score move without changing the median?'}</p>
        <div className="cm-controls">
          <label className="cm-label" htmlFor="example-score">Last score <b>{score} / 100</b></label>
          <input id="example-score" type="range" min="0" max="100" step="1" value={score} style={{ '--fill': `${score}%` }}
            aria-valuetext={`${score} out of 100`} onChange={e => { setAnimate(false); setScore(Number(e.target.value)); }} />
          <div className="cm-options" role="group" aria-label="Example scores">
            {[15, 45, 65, 95].map(n => <button type="button" key={n} aria-pressed={n === score} onClick={() => { setAnimate(true); setScore(n); }}>{n}</button>)}
          </div>
        </div>
        <output className="cm-answer" aria-live="polite" aria-atomic="true">
          <b>{fit ? slope.toFixed(1) : Number(mean.toFixed(1))}</b>{' '}
          <span>{fit ? 'points per practice set along the fitted line.' : `is the mean. The median is ${median}.`}</span>
        </output>
      </div>
      <div className="cm-figure">
        <div className="cm-summary">
          {fit ? `Slope = ${slope.toFixed(1)}   ·   R² ≈ ${r2.toFixed(3)}` : <><span>━ Mean {Number(mean.toFixed(1))}</span><span className="cm-median">┄ Median {median}</span></>}
        </div>
        <ScorePlot score={score} fit={fit} motion={animate && motion} />
        <p className="cm-note">{fit ? 'These five scores are invented. The slope alone can’t tell us whether practice improves scores.' :
          `In order: ${points.map(point => point.y).sort((a, b) => a - b).join(', ')}. The median is the third score.`}</p>
      </div>
    </div>
  );
}
