'use client';

import { useCallback, useRef } from 'react';
import { useLabMotion, useMovement } from '@/hooks/useLabMotion';
import styles from '../shared/LessonPlot.module.css';

export function percent(probability) {
  if (probability > 0 && probability < 0.00005) return '<0.01%';
  if (probability < 1 && probability > 0.99995) return '>99.99%';
  return `${(100 * probability).toFixed(2)}%`;
}

function Run({ n, flips, heads, targetX, targetY }) {
  const enabled = useLabMotion();
  const coins = useRef(null);
  const marker = useRef(null);
  const revealed = useRef(0);
  const rows = Math.ceil(n / 10);
  const startY = 35 * rows + 16;
  const draw = useCallback((t, api) => {
    if (!flips.length) return;
    const tokens = coins.current.children;
    if (t === 0 || !api) revealed.current = 0;
    for (let i = revealed.current; i < flips.length; i++) {
      const phase = api ? api.reveal(t, i, flips.length) : 1;
      if (phase === 0 && t > 0) break;
      if (phase === 1) revealed.current = i + 1;
      tokens[i].setAttribute('opacity', 0.16 + phase * 0.84);
      tokens[i].setAttribute('transform', `translate(0 ${(1 - phase) * -6})`);
    }
    const cx = api ? api.collect(t, 266, targetX, 0) : targetX;
    const cy = api ? api.collect(t, startY, targetY, 1) : targetY;
    marker.current.setAttribute('opacity', t < 0.58 ? 0 : 1);
    marker.current.setAttribute('transform', `translate(${cx} ${cy})`);
  }, [flips, startY, targetX, targetY]);
  useMovement(enabled && flips.length > 0, Math.min(1220, 520 + 41 * n), draw);

  return (
    <g pointerEvents="none">
      <g ref={coins} key={flips.length ? 'filled' : 'empty'}>
        {Array.from({ length: n }, (_, i) => {
          const row = Math.floor(i / 10);
          const columns = Math.min(10, n - row * 10);
          const cx = 266 + (i % 10 - (columns - 1) / 2) * 40;
          const cy = 22 + 35 * row;
          return (
            <g key={i}>
              <circle cx={cx} cy={cy} r="14" fill={flips[i] ? '#87eddb' : '#1c2d44'}
                stroke={flips[i] ? '#87eddb' : '#657996'} strokeWidth="1.3" />
              {flips.length > 0 && (
                <text x={cx} y={cy} dominantBaseline="central" textAnchor="middle" fontWeight="650"
                  fill={flips[i] ? '#082523' : '#ccdaeb'}>{flips[i] ? 'H' : 'T'}</text>
              )}
            </g>
          );
        })}
      </g>
      {flips.length > 0 && (
        <g ref={marker} transform={`translate(${targetX} ${targetY})`}>
          <rect x="-16" y="-12" width="32" height="24" rx="6" fill="#ffd28c" />
          <path d="M-5 11H5L0 17Z" fill="#ffd28c" />
          <text fill="#312314" textAnchor="middle" dominantBaseline="central" fontWeight="700">{heads}</text>
        </g>
      )}
    </g>
  );
}

export default function CoinPlot({ model, results, inspect, setInspect }) {
  const { last, recent, counts, total } = results;
  const n = model.length - 1;
  const heads = recent.at(-1) ?? 0;
  const frequencies = counts.map(count => total ? count / total : 0);
  // Both series share the same labelled vertical scale. A single run can
  // put 100% of the observations in a column even when its model mass is tiny.
  const max = Math.ceil(5 * Math.max(...model, ...frequencies)) / 5;
  const base = Math.ceil(n / 10) * 35 + 246;
  const step = 412 / model.length;
  const w = Math.min(step * 0.78, 46);
  const x = k => 60 + step * (k + 0.5);
  const y = value => base - value * 194 / max;
  const stride = Math.ceil(n / 10);
  const peak = Math.max(frequencies[heads], model[heads]);

  return (
    <div className={styles.chart}>
      <div className={styles.legend}>
        <span><i className={`${styles.violet} ${styles.bar}`} />Model probability</span>
        <span><i className={styles.mint} />Observed fraction</span>
      </div>
      <svg viewBox={`0 0 492 ${base + 62}`} className={styles.plot} role="img"
        aria-label={`Binomial model. ${total} completed runs. ${total ? 'Last run ' + heads + ' heads in ' + n + ' flips.' : ''} The table below lists the probabilities.`}>
        {[0, 0.25, 0.5, 0.75, 1].map(fraction => (
          <g key={fraction}>
            <path stroke="#3c4c61" d={`M60 ${y(fraction * max)}H472`} />
            <text x="54" y={y(fraction * max) + 5} textAnchor="end">{Math.round(fraction * max * 100)}%</text>
          </g>
        ))}
        {model.map((probability, k) => (
          <g key={k} data-heads={k} style={{ cursor: 'pointer' }} onPointerDown={() => setInspect(k)}>
            <rect x={x(k) - step / 2} y={base - 195} width={step} height="196"
              fill={k === inspect ? '#ffffff' : 'transparent'} fillOpacity=".06" />
            <rect x={x(k) - w / 2} y={y(probability)} width={w} height={base - y(probability)}
              fill={k === inspect ? '#c2adff' : '#8875d8'} rx={Math.min(3, w / 5)} />
            {total > 0 && <circle cx={x(k)} cy={y(frequencies[k])} r={Math.min(step * 0.38, 5)}
              stroke="#112335" strokeWidth="1.25" fill="#78f5d9" />}
            {(k % stride === 0 && n - k >= stride || k === n) &&
              <text x={x(k)} y={base + 24} textAnchor="middle">{k}</text>}
            <title>{`${k} heads. Model ${percent(probability)}. ${total ? counts[k] + ' of ' + total + ' runs.' : 'No runs yet.'}`}</title>
          </g>
        ))}
        <text x="266" y={base + 52} textAnchor="middle">Number of heads (k)</text>
        <Run n={n} flips={last} heads={heads} targetX={x(heads)} targetY={y(peak) - 22} />
      </svg>
      <div className={styles.between}>
        <label htmlFor="inspect-heads">Inspect <strong className={styles.violet}>k = {inspect}</strong></label>
        <span>Model <strong>{percent(model[inspect])}</strong></span>
        {total > 0 && <span>Observed <strong className={styles.mint}>{percent(frequencies[inspect])}</strong></span>}
      </div>
      <input type="range" id="inspect-heads" value={inspect} min="0" max={n} step="1"
        aria-valuetext={`${inspect} heads. Model ${percent(model[inspect])}. ${total ? counts[inspect] + ' of ' + total + ' runs.' : 'No runs yet.'}`}
        onChange={event => setInspect(event.target.valueAsNumber)} />
    </div>
  );
}
