'use client';

import React, { useMemo, useRef, useState } from 'react';
import { VisualizationContainer } from '../../ui/VisualizationContainer';
import { ProgressBar, ProgressNavigation } from '../../ui/ProgressBar';
import { useMathJax } from '@/hooks/useMathJax';
import { histogram, intervalStats } from '@/lib/statistics/measurementHistogram';
import { tutorial_3_0_1 } from '@/tutorials/chapter3';
import MeasurementPlot from './MeasurementPlot';
import styles from '../../shared/LessonPlot.module.css';

const steps = [
  ['What changes when you measure instead of count?',
    'A coin can land heads or tails. A measurement error can fall anywhere along a scale. Each small tick below the bars marks one of 1,000 simulated errors.'],
  ['Can a wider bar hold more readings even if it’s shorter?',
    'Compare the highlighted bar with 5 bins and 10 bins. Its area gives the fraction of readings it contains. Select any bar to inspect it.'],
  ['Does changing the bins change the probability?',
    'Choose an interval, then change the number of bins. Compare the readings inside the interval with the shaded area under the model.'],
  ['When do we add, and when do we integrate?',
    'For a count, add the probabilities of the possible values. For a continuous measurement, integrate the density across the interval.'],
];
const percent = value => value > 0 && value < 0.00005 ? '<0.01%' : `${(100 * value).toFixed(2)}%`;

const Comparison = React.memo(function Comparison() {
  const ref = useRef(null);
  useMathJax(ref, []);
  return (
    <div className="grid gap-4 sm:grid-cols-2 mt-4" ref={ref}>
      <div className="min-w-0 text-center">
        <strong>Discrete count</strong>
        <div dangerouslySetInnerHTML={{ __html: '\\[P(a \\le X \\le b) = \\sum_{a \\le k \\le b}P(X=k)\\]' }} />
      </div>
      <div className="min-w-0 text-center">
        <strong>Continuous measurement</strong>
        <div dangerouslySetInnerHTML={{ __html: '\\[P(a \\le X \\le b) = \\int_a^b f(x)\\,dx\\]' }} />
      </div>
    </div>
  );
});

export default function BridgeToContinuous() {
  const [step, setStep] = useState(0);
  const [{ size, animateBars }, setSize] = useState({ size: 10, animateBars: false });
  const [{ fields, animateBounds }, setRange] = useState({ fields: ['-0.4', '0.4'], animateBounds: false });
  const [focusX, setFocus] = useState(0);
  const bins = useMemo(() => histogram(size), [size]);
  const active = Math.min(size - 1, Math.floor((focusX + 2) * size / 4));
  const selected = bins[active];
  const select = index => setFocus((bins[index].left + bins[index].right) / 2);
  const [lower, upper] = fields.map(Number);
  const valid = fields.every(v => v !== '' && Number.isFinite(Number(v))) &&
    lower >= -2 && upper <= 2 && lower < upper;
  const interval = step >= 2 && valid ? [lower, upper] : null;
  const stats = useMemo(() => valid ? intervalStats(lower, upper) : null, [valid, lower, upper]);

  return (
    <VisualizationContainer className={styles.shell} title="From counts to measurements"
      tutorialSteps={tutorial_3_0_1} tutorialKey="bridge-to-continuous-3-0-1">
      <div>
        <ProgressBar current={step + 1} total={steps.length} label="From histograms to probability" variant="purple" />
        <ProgressNavigation current={step + 1} total={steps.length} variant="purple"
          onPrevious={() => setStep(step - 1)} onNext={() => setStep(step + 1)} />
      </div>
      <section className={styles.lab} aria-label="Measurement errors">
        <h3 className={styles.question} aria-live="polite">{steps[step][0]}</h3>
        <p className={styles.prompt}>{steps[step][1]}</p>
        <div className={styles.pair}>
          <MeasurementPlot bins={bins} active={step === 1 ? active : null} interval={interval}
            animateBars={animateBars} animateBounds={animateBounds} onSelect={step === 1 ? select : undefined} />
          <div className={styles.stack}>
            <div>
              <div className={styles.between}>
                <label htmlFor="bin-slider">Number of bins</label>
                <strong className={styles.violet}>{size}</strong>
              </div>
              <input type="range" min="5" max="50" step="1" id="bin-slider" value={size}
                onChange={e => setSize({ size: e.target.valueAsNumber, animateBars: false })} />
              <div className={styles.equal}>
                {[5,10,20,50].map(value => (
                  <button key={value} type="button" aria-pressed={size === value} aria-label={`${value} bins`}
                    onClick={() => setSize({ size: value, animateBars: true })}>{value}</button>
                ))}
              </div>
            </div>
            {step === 0 && (
              <p role="status">
                Each bin spans <strong className={styles.violet}>{(4 / size).toFixed(3)} mm</strong>.
                The same 1,000 readings go into {size} bins. Compare 5 bins with 50.
              </p>
            )}
            {step === 1 && (
              <div>
                <div className={styles.between}>
                  <label htmlFor="inspected-bin">Selected bin</label>
                  <strong className={styles.gold}>{active + 1} of {size}</strong>
                </div>
                <input type="range" min="1" max={size} id="inspected-bin" value={active + 1}
                  onChange={e => select(e.target.valueAsNumber - 1)} />
                <p role="status">
                  <strong className={styles.gold}>{selected.count} readings</strong> from {selected.left.toFixed(3)} to {selected.right.toFixed(3)} mm.
                  {' '}That’s {(selected.count / 10).toFixed(1)}% of the sample.
                </p>
              </div>
            )}
            {step >= 2 && (
              <div className={styles.stack}>
                <div>
                  <div className={styles.row}>
                    {['Lower limit', 'Upper limit'].map((label, i) => (
                      <label key={label} className="grid gap-1">
                        <span className={styles.subtle}>{label}</span>
                        <input type="number" min="-2" max="2" step="any" value={fields[i]}
                          aria-invalid={!valid} aria-describedby={valid ? undefined : 'interval-error'}
                          onChange={e => setRange({ fields: fields.map((v, j) => j === i ? e.target.value : v), animateBounds: false })} />
                      </label>
                    ))}
                  </div>
                  {!valid && <p id="interval-error" role="alert" className={styles.error}>
                    Enter two values between −2 and 2, with the lower limit first.
                  </p>}
                </div>
                <div className={styles.equal}>
                  {[0.4,0.5,1].map(limit => (
                    <button type="button" key={limit} aria-label={`From −${limit} to ${limit}`}
                      aria-pressed={valid && lower === -limit && upper === limit}
                      onClick={() => setRange({ fields: [String(-limit), String(limit)], animateBounds: true })}>
                      ±{limit}
                    </button>
                  ))}
                </div>
                {stats && (
                  <div role="status">
                    <div className={styles.between}>
                      <span>{stats.count} of 1,000 readings</span>
                      <strong className={styles.violet}>{percent(stats.fraction)}</strong>
                    </div>
                    <div className={styles.between}>
                      <span>Normal model</span>
                      <strong className={styles.mint}>{percent(stats.probability)}</strong>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <div className={styles.note}>
          {step === 0 && 'The normal curve models errors with mean 0 and standard deviation 0.5 mm. Narrower bins can reveal more detail and more random variation.'}
          {step === 1 && <>Density is the sample fraction divided by bin width. Here the height is <strong>
            {(selected.count / 1000).toFixed(3)} ÷ (4/{size}) = {Number(selected.height.toFixed(5))}
          </strong> per mm. The areas of all the bars add up to 1.</>}
          {step === 2 && 'The sample count uses individual readings, even when a limit cuts through a bin. The count and the shaded area stay fixed when you change the bin width.'}
          {step === 3 && <>
            A single point has zero area under a continuous density. A rounded reading, such as 0.5 mm to the nearest tenth,
            represents a whole interval of measurement errors.
            <Comparison />
          </>}
        </div>
      </section>
    </VisualizationContainer>
  );
}
