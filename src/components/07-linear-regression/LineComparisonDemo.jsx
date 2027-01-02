'use client';

import { useCallback, useId, useRef, useState } from 'react';
import { useLabMotion, useMovement } from '@/hooks/useLabMotion';
import { CORRELATION_EXAMPLE_DATA as points } from '@/lib/statistics/correlationExample';
import { optimalRegression as fit, predict, squaredError } from '@/lib/statistics/leastSquaresExample';
import styles from '../shared/LessonPlot.module.css';

const presets = [['Too Flat', 10], ['Optimal (Least Squares)', fit.b1], ['Too Steep', 20]];
const maxSlope = 22;
const lossText = value => value.toFixed(value - fit.sse < 0.005 ? 5 : 2);
const x = value => Math.round((44 + (value - 0.82) / 0.78 * 414) * 100) / 100;
const y = value => Math.round((262 - (value - 83) * 12) * 100) / 100;
const lossX = slope => 9 + slope / maxSlope * 222;
const lossY = sse => 84 - sse * 0.43;
// The loss is quadratic in the slope, so one quadratic Bézier is exact.
const startY = lossY(squaredError(0));
const endY = lossY(squaredError(maxSlope));
const controlY = 2 * lossY(squaredError(maxSlope / 2)) - (startY + endY) / 2;
const lossCurve = `M9 ${startY}Q120 ${controlY} 231 ${endY}`;

export default function LineComparisonDemo() {
  const [{ slope, animate }, setLine] = useState({ slope: 10, animate: false });
  const [residuals, setResiduals] = useState(true);
  const slopeId = useId();
  const enabled = useLabMotion();
  const line = useRef(null);
  const errors = useRef(null);
  const marker = useRef(null);
  const lossLabel = useRef(null);
  const slopeLabel = useRef(null);
  const current = useRef(slope);
  const start = useRef(slope);
  const loss = squaredError(slope);

  const draw = useCallback((t, api) => {
    if (t === 0) start.current = current.current;
    const value = api ? api.glide(t, start.current, slope) : slope;
    current.current = value;
    const height = at => y(api
      ? api.pivot(t, start.current, slope, at - fit.xMean, fit.yMean)
      : predict(slope, at));
    line.current.setAttribute('y1', height(0.82));
    line.current.setAttribute('y2', height(1.60));
    const segments = errors.current.children;
    for (let i = 0; i < points.length; ++i) segments[i].setAttribute('y2', height(points[i].x));

    const sse = squaredError(value);
    marker.current.setAttribute('cx', lossX(value));
    marker.current.setAttribute('cy', lossY(sse));
    slopeLabel.current.textContent = value.toFixed(3);
    lossLabel.current.textContent = lossText(sse);
  }, [slope]);
  useMovement(enabled && animate, 400, draw);

  return (
    <section className={styles.lab} aria-label="Regression line comparison">
      <h3 className={styles.question}>Which slope makes the squared errors smallest?</h3>
      <p className={styles.prompt}>
        Tilt the line through the mean point of the 20 fuel samples from section 7.1. Watch the vertical gaps change.
      </p>
      <div className={styles.pair}>
        <div className={styles.chart}>
          <div className={styles.legend}>
            <span><i style={{color:'#f3f6fa'}} />Fuel sample</span>
            <span><i className={styles.gold} />Mean point</span>
            {residuals && <span><i className={`${styles.line} ${styles.violet}`} />Residual</span>}
          </div>
          <svg className={styles.plot} viewBox="0 0 476 322" role="img"
            aria-label={`Line with slope ${slope.toFixed(3)} through (1.196, 92.1605). Squared errors sum to ${lossText(loss)}.`}>
            <text x="44" y="22">Heating value (Btu)</text>
            {[85, 90, 95, 100].map(tick => (
              <g key={tick}>
                <path d={`M44 ${y(tick)}H458`} stroke="#354558" />
                <text x="35" y={y(tick) + 5} textAnchor="end">{tick}</text>
              </g>
            ))}
            <path d="M44 34V262H458" stroke="#8192a7" fill="none" />
            {[0.9, 1.1, 1.3, 1.5].map(tick => (
              <text key={tick} x={x(tick)} y="285" textAnchor="middle">{tick}</text>
            ))}
            <text x="251" y="312" textAnchor="middle">Specific gravity</text>
            <g ref={errors} stroke="#c6afff" strokeWidth="2.3" visibility={residuals ? 'visible' : 'hidden'}>
              {points.map((pt, i) => (
                <line key={i} x1={x(pt.x)} x2={x(pt.x)} y1={y(pt.y)} y2={y(predict(slope, pt.x))} />
              ))}
            </g>
            <line ref={line} x1="44" x2="458" stroke="#72e6cf" strokeWidth="3"
              y1={y(predict(slope, 0.82))} y2={y(predict(slope, 1.60))} />
            <g stroke="#111a29" strokeWidth="1.5" fill="#f2f6fa">
              {points.map((pt, i) => (
                <circle key={i} cx={x(pt.x)} cy={y(pt.y)} r="4.7">
                  <title>{`Specific gravity ${pt.x}, heating value ${pt.y}`}</title>
                </circle>
              ))}
            </g>
            <circle cx={x(fit.xMean)} cy={y(fit.yMean)} r="6" fill="#ffd28c" stroke="#111a29" strokeWidth="2" />
          </svg>
        </div>
        <div className={styles.stack}>
          <div>
            <div className="grid gap-1">
              <span>Sum of squared errors</span>
              <strong ref={lossLabel} className={`${styles.mint} ${styles.result}`}>{lossText(loss)}</strong>
            </div>
            <svg className="block w-full" viewBox="0 0 240 96" aria-hidden="true">
              <path d="M9 84H231" stroke="#485974" />
              <path d={lossCurve} stroke="#97aec9" strokeWidth="1.6" fill="none" />
              <path d={`M${lossX(fit.b1)} ${lossY(fit.sse)}V94`} stroke="#ffd28c" strokeWidth="2" />
              <circle ref={marker} cx={lossX(slope)} cy={lossY(loss)} r="5" fill="#72e6cf" stroke="#111a29" strokeWidth="1.5" />
            </svg>
            <input id={slopeId} type="range" min="0" max={maxSlope} step="0.01" value={slope}
              aria-valuetext={`${slope.toFixed(3)}, sum of squared errors ${lossText(loss)}`}
              onChange={event => setLine({ slope: event.target.valueAsNumber, animate: false })} />
            <div className={styles.between}>
              <span className={styles.subtle}>0</span>
              <label htmlFor={slopeId}>Slope <strong ref={slopeLabel} aria-hidden="true" className={styles.mint}>{slope.toFixed(3)}</strong></label>
              <span className={styles.subtle}>{maxSlope}</span>
            </div>
          </div>
          <div className={styles.choices}>
            {presets.map(([label, value]) => (
              <button key={label} type="button" aria-pressed={slope === value}
                onClick={() => setLine({ slope: value, animate: true })}>
                {label} <span aria-hidden="true">{Number(value.toFixed(3))}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setResiduals(current => !current)}>
            {residuals ? 'Hide' : 'Show'} Residuals
          </button>
        </div>
      </div>
      <p className={styles.note} role="status">
        {slope === fit.b1
          ? `The minimum is about ${lossText(fit.sse)} at a slope of ${fit.b1.toFixed(5)}. `
          : `At this slope, the squared errors add up to ${lossText(loss)}. ${loss - fit.sse < 0.005 ? 'Select Optimal to see the exact fit. ' : 'Can you make that sum smaller? '}`}
        Each residual is a vertical gap with a sign. For every line here the signed gaps sum to zero,
        so we square them before adding.
      </p>
    </section>
  );
}
