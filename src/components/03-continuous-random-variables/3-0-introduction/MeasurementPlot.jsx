'use client';

import { useCallback, useId, useRef } from 'react';
import { useLabMotion, useMovement } from '@/hooks/useLabMotion';
import { alignBins, readings } from '@/lib/statistics/measurementHistogram';
import styles from '../../shared/LessonPlot.module.css';

const x = value => 48 + 103 * (value + 2);
const base = 228;
const y = density => base - 190 * density;
const marks = readings.map(value => `M${x(value).toFixed(2)} 236v10`).join('');
const normal = Array.from({length: 241}, (_, i) => {
  const v = i / 60 - 2;
  const density = Math.exp(-2 * v * v) / (0.5 * Math.sqrt(2 * Math.PI));
  return `${i ? 'L' : 'M'}${x(v).toFixed(2)} ${y(density).toFixed(2)}`;
}).join('');

function Bars({ bins, active, enabled, onSelect }) {
  const exact = useRef(null);
  const tween = useRef(null);
  const visible = useRef(bins);
  const parts = useRef(null);
  const draw = useCallback((t, api) => {
    if (!api) {
      visible.current = bins;
      exact.current.removeAttribute('visibility');
      tween.current.removeAttribute('d');
      return;
    }
    if (t === 0) {
      parts.current = alignBins(visible.current, bins);
      exact.current.setAttribute('visibility', 'hidden');
    }
    let d = `M48 ${base}`;
    for (const part of parts.current) {
      part.height = api.glide(t, part.from, part.to);
      d += `V${y(part.height).toFixed(2)}H${x(part.right).toFixed(2)}`;
    }
    visible.current = parts.current;
    tween.current.setAttribute('d', d + `V${base}Z`);
  }, [bins]);
  useMovement(enabled, 380, draw);

  return (
    <g fill="#8174ca" stroke="#b8a7fc" strokeWidth="1">
      <path ref={tween} />
      <g ref={exact} style={{ cursor: onSelect ? 'pointer' : undefined }}>
        {bins.map((bin, i) => (
          <rect key={i} data-bin={i} x={x(bin.left)} y={y(bin.height)}
            width={x(bin.right) - x(bin.left)} height={base - y(bin.height)}
            fill={i === active ? '#ffd28c' : undefined}
            stroke={i === active ? '#ffe6b9' : '#302d51'}
            onPointerDown={onSelect && (() => onSelect(i))}>
            <title>{`Bin ${i + 1}, ${bin.count} readings`}</title>
          </rect>
        ))}
      </g>
    </g>
  );
}

function ModelArea({ lower, upper, motion }) {
  const id = useId().replace(/:/g, '');
  const area = useRef(null);
  const edges = useRef(null);
  const current = useRef([lower, upper]);
  const start = useRef(null);
  const draw = useCallback((t, api) => {
    if (t === 0) start.current = current.current;
    const a = api ? api.glide(t, start.current[0], lower) : lower;
    const b = api ? api.glide(t, start.current[1], upper) : upper;
    current.current = [a, b];
    area.current.setAttribute('x', x(a));
    area.current.setAttribute('width', x(b) - x(a));
    edges.current.setAttribute('d', `M${x(a)} 36V246M${x(b)} 36V246`);
  }, [lower, upper]);
  useMovement(motion, 300, draw);
  return (
    <g pointerEvents="none">
      <defs>
        <clipPath id={id}>
          <rect ref={area} x={x(lower)} y="0" width={x(upper) - x(lower)} height="251" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <path d={normal + 'V228H48Z'} fill="#36e9c6" fillOpacity=".55" />
        <path d={marks} stroke="#78f7da" strokeWidth="1.6" />
      </g>
      <path ref={edges} d={`M${x(lower)} 36V246M${x(upper)} 36V246`} stroke="#abffed" strokeDasharray="4 4" strokeWidth="2" />
    </g>
  );
}

export default function MeasurementPlot({ bins, active, interval, animateBars, animateBounds, onSelect }) {
  const motion = useLabMotion();
  return (
    <div className={styles.chart}>
      <div className={styles.legend}>
        <span><i className={`${styles.violet} ${styles.bar}`} />Sample</span>
        <span><i className={`${styles.mint} ${styles.line}`} />Normal model</span>
        {active !== null && <span><i className={`${styles.gold} ${styles.bar}`} />Selected bin</span>}
      </div>
      <svg className={styles.plot} viewBox="0 0 482 308" role="img"
        aria-label={`Histogram of 1,000 errors in ${bins.length} bins and a normal density curve. ${interval ? 'Shaded from ' + interval[0] + ' to ' + interval[1] + ' mm.' : ''}`}>
        <text x="48" y="24">Density</text>
        {[0, 0.25, 0.5, 0.75, 1].map(value => (
          <g key={value}>
            <path d={`M48 ${y(value)}H460`} stroke="#394a61" />
            <text x="41" y={y(value) + 5} textAnchor="end">{value}</text>
          </g>
        ))}
        <Bars bins={bins} active={active} enabled={motion && animateBars} onSelect={onSelect} />
        <path d="M48 38V228H460" stroke="#b2c3d5" fill="none" />
        <path d={marks} stroke="#ab9fe5" strokeOpacity="0.6" strokeWidth="1.2" />
        {interval && <ModelArea lower={interval[0]} upper={interval[1]} motion={motion && animateBounds} />}
        <path d={normal} stroke="#8ff4dc" fill="none" strokeWidth="3" pointerEvents="none" />
        {[-2,-1,0,1,2].map(value => (
          <text key={value} x={x(value)} y="269" textAnchor="middle">{value}</text>
        ))}
        <text x="254" y="299" textAnchor="middle">Measurement error (mm)</text>
      </svg>
    </div>
  );
}
