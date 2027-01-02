'use client';

import { useCallback, useId, useMemo, useRef, useState } from 'react';
import { useLabMotion, useMovement } from '@/hooks/useLabMotion';
import { intervalLabel } from '@/lib/statistics/knownVariance';
import styles from '../shared/LessonPlot.module.css';

const sides = [
  ['left', 'μ < 40', 'Left tail'],
  ['two', 'μ ≠ 40', 'Both tails'],
  ['right', 'μ > 40', 'Right tail'],
];
const x = z => 240 + 54 * z;
const baseline = 185;
const zoomBase = 347;
const zoomX = z => 24 + (z - 2.8) * 360;
const bell = z => Math.exp(-z * z / 2);
function curve(start, end, scale, floor, height) {
  return Array.from({ length: 321 }, (_, i) => {
    const z = start + (end - start) * i / 320;
    return `${i ? 'L' : 'M'}${scale(z).toFixed(2)} ${(floor - height * bell(z)).toFixed(3)}`;
  }).join('');
}
const normal = curve(-4, 4, x, baseline, 152);
const detail = curve(2.8, 4, zoomX, zoomBase, 71 / bell(2.8));

// Each selected tail has its own clip. No path ever joins two outer regions
// through the centre, even when the alternative changes mid-transition.
function Density({ path, floor, ranges, areaId, showP, motion }) {
  const clip = useRef(null);
  const sweep = useCallback((t, api) => {
    const fraction = api ? api.glide(t, 0, 1) : 1;
    ranges.forEach(([a, b], index) => {
      const width = (b - a) * fraction;
      const rect = clip.current.children[index];
      // Sweep outward from the observed boundary, never across the centre
      // of a two-sided test. A change in alpha leaves these clips alone.
      rect.setAttribute('x', a === 24 ? b - width : a);
      rect.setAttribute('width', width);
    });
  }, [ranges]);
  useMovement(motion && showP, 310, sweep);

  return (
    <>
      <defs>
        <clipPath ref={clip} id={areaId}>
          {ranges.map(([a, b]) => <rect key={a} x={a} y="0" width={b - a} height={floor} />)}
        </clipPath>
      </defs>
      <path d={path + `V${floor}H24Z`} fill="#23364e" />
      {showP && <path d={path + `V${floor}H24Z`} fill="#64d9c5" clipPath={`url(#${areaId})`} />}
      <path d={path} fill="none" stroke="#cee2f9" strokeWidth="1.8" />
      <path d={`M24 ${floor}H456`} stroke="#72849b" />
    </>
  );
}

function TailPlot({ test, side, showCritical, showP }) {
  const { zStat: z, criticalValue: cutoff, pValue } = test;
  const motion = useLabMotion();
  const id = useId().replace(/:/g, '');
  const bounds = useRef(null);
  const zoomCutoff = useRef(null);
  const current = useRef(cutoff);
  const start = useRef(cutoff);
  const left = side === 'left';
  const both = side === 'two';
  const regions = useMemo(() => {
    if (left) return [[24, x(z)]];
    if (both) return [[24, x(-z)], [x(z), 456]];
    return [[x(z), 456]];
  }, [left, both, z]);
  const detailRegion = useMemo(() => left ? [[24, zoomX(z)]] : [[zoomX(z), 456]], [left, z]);

  const draw = useCallback((t, api) => {
    if (t === 0) start.current = current.current;
    const value = api ? api.glide(t, start.current, cutoff) : cutoff;
    current.current = value;
    for (const [index, sign] of [-1, 1].entries()) {
      const group = bounds.current.children[index];
      const pos = x(sign * value);
      group.setAttribute('transform', `translate(${pos} 0)`);
      group.querySelector('path').setAttribute('d', `M0 191H${x(sign * 4) - pos}`);
    }
    zoomCutoff.current.setAttribute('transform', `translate(${zoomX(value)} 0)`);
  }, [cutoff]);
  useMovement(motion && showCritical, 360, draw);

  return (
    <svg className={styles.plot} viewBox="0 0 480 378" role="img"
      aria-label={`Standard normal under the null. Observed z is ${z.toFixed(3)}. ${both ? 'Two separate tails' : left ? 'Area to the left of z' : 'Area to the right of z'}. The p-value is ${pValue.toFixed(6)}. The lower view magnifies the right tail.`}>
      <text x="24" y="19">Standard normal under H₀</text>
      <Density path={normal} floor={baseline} ranges={regions} areaId={id + 'areas'} showP={showP} motion={motion} />
      <g ref={bounds} stroke="#ffd28c" visibility={showCritical ? 'visible' : 'hidden'}>
        {[-1, 1].map(sign => (
          <g key={sign} transform={`translate(${x(sign * cutoff)} 0)`}
            display={both || (sign < 0) === left ? undefined : 'none'}>
            <line y1="62" y2="191" strokeWidth="2" strokeDasharray="5 5" />
            <path d={`M0 191H${x(sign * 4) - x(sign * cutoff)}`} strokeWidth="5" />
          </g>
        ))}
      </g>
      <text x="456" y="37" textAnchor="end" fill="#86efdc">z = {z.toFixed(3)}</text>
      <path d={`M${x(z)} 45V185`} stroke="#80f0d8" strokeWidth="2" />
      <circle cx={x(z)} cy={baseline} r="4" fill="#80f0d8" />
      {both && showP && <path d={`M${x(-z)} 45V185`} stroke="#80f0d8" strokeWidth="2" strokeDasharray="3 3" />}
      {[-4,-3,-2,-1,0,1,2,3,4].map(tick => (
        <text key={tick} x={x(tick)} y="215" textAnchor="middle">{tick}</text>
      ))}
      <path d="M24 234H456" stroke="#34445a" />
      <text x="24" y="261">Right tail enlarged</text>
      <text x="456" y="261" textAnchor="end" fill="#86efdc">{left ? 'Beyond z excluded' : both ? 'One of two tails' : 'Beyond z included'}</text>
      <Density path={detail} floor={zoomBase} ranges={detailRegion} areaId={id + 'detail'} showP={showP} motion={motion} />
      <g clipPath={`url(#${id}zoom)`} visibility={showCritical && !left ? 'visible' : 'hidden'}>
        <defs><clipPath id={id + 'zoom'}><rect x="24" y="270" width="432" height="80" /></clipPath></defs>
        <g ref={zoomCutoff} transform={`translate(${zoomX(cutoff)} 0)`}>
          <line y1="276" y2={zoomBase} stroke="#ffd28c" strokeWidth="2" strokeDasharray="5 5" />
        </g>
      </g>
      <path d={`M${zoomX(z)} 276V347`} stroke="#80f0d8" strokeWidth="2" />
      <text x={zoomX(z) + 34} y="289" fill="#86efdc">{z.toFixed(3)}</text>
      {[2.8,3.2,3.6,4].map(tick => (
        <text key={tick} x={zoomX(tick)} y="370" textAnchor="middle">{tick.toFixed(1)}</text>
      ))}
    </svg>
  );
}

export default function NormalTails({ test, side, setSide, alpha, setAlpha }) {
  const [showCritical, setCritical] = useState(true);
  const [showP, setP] = useState(true);
  const { criticalValue: cutoff, pValue, rejectH0, confidenceInterval } = test;
  const sign = side === 'two' ? '±' : side === 'left' ? '−' : '';
  return (
    <section className={styles.lab} aria-label="Normal test tails">
      <h3 className={styles.question}>Which results count as more extreme?</h3>
      <p className={styles.prompt}>
        The sample mean is {test.sampleMean.toFixed(3)} kg/cm², {test.zStat.toFixed(3)} standard errors above 40.
        Keep the sample fixed and compare the three alternatives.
      </p>
      <div className={styles.pair}>
        <div className={styles.chart}>
          <TailPlot test={test} side={side} showCritical={showCritical} showP={showP} />
        </div>
        <div className={styles.stack}>
          <div role="group" aria-label="Alternative hypothesis" className={styles.choices}>
            <strong>Alternative hypothesis</strong>
            {sides.map(([value, label, direction]) => (
              <button key={value} type="button" aria-pressed={side === value} onClick={() => setSide(value)}>
                {label} <span>{direction}</span>
              </button>
            ))}
          </div>
          <div role="group" aria-label="Significance level">
            <strong>Significance level α</strong>
            <div className={styles.equal} style={{marginTop: '.4rem'}}>
              {[0.001, 0.01, 0.05, 0.1].map(level => (
                <button type="button" key={level} aria-label={`α = ${level}`}
                  aria-pressed={alpha === level} onClick={() => setAlpha(level)}>{level}</button>
              ))}
            </div>
          </div>
          <div className={styles.choices}>
            <button type="button" aria-label="Critical Values" aria-pressed={showCritical} onClick={() => setCritical(v => !v)}>
              <strong className={styles.gold}>Critical Values</strong><span>{sign}{cutoff.toFixed(3)}</span>
            </button>
            <button type="button" aria-label="P-Value Area" aria-pressed={showP} onClick={() => setP(v => !v)}>
              <strong className={styles.mint}>P-Value Area</strong><span>{pValue.toFixed(6)}</span>
            </button>
          </div>
        </div>
      </div>
      <div className={styles.note} role="status">
        <p>
          {side === 'two'
            ? `Two equal tails count. Each contributes ${(pValue / 2).toFixed(6)}. `
            : side === 'left' ? 'A decrease would give a low z. Almost all of the curve is left of the observed z. '
              : 'For an increase, count only the area to the right of the observed z. '}
          <strong className={styles.mint}>p = {pValue.toFixed(6)}</strong> is {rejectH0 ? 'below' : 'above'} α = {alpha}.
          {' '}<strong>{rejectH0 ? 'Reject' : 'Fail to reject'} H₀.</strong>
        </p>
        <p className="mt-2">
          The matching {Number(((1 - alpha) * 100).toFixed(1))}% {side === 'two' ? 'two-sided' : 'one-sided'} confidence
          interval {intervalLabel(confidenceInterval)} {confidenceInterval.contains ? 'includes' : 'excludes'} 40.
        </p>
      </div>
      <p className={`${styles.subtle} mt-3`}>
        Try α = 0.001. Why do the right-tailed and two-sided tests disagree? In a study, choose the alternative
        and α before seeing the data.
      </p>
    </section>
  );
}
