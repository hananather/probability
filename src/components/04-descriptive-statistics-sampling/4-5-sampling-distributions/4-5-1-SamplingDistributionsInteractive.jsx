'use client';

import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Pause, Play, RefreshCw, Users } from 'lucide-react';
import { VisualizationContainer, VisualizationSection } from '@/components/ui/VisualizationContainer';
import { Button } from '@/components/ui/button';
import { RangeSlider } from '@/components/ui/RangeSlider';
import { colors, cn, typography } from '@/lib/design-system';
import { Chapter4ReferenceSheet } from '../../reference-sheets/Chapter4ReferenceSheet';
import { dice, drawPositions, emptyRun, populationMean, populationSD, recordMeans, standardError } from './diceSampling';

const faces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

function intervalText(i) {
  return `${1 + i / 4} ≤ x̄ ${i === 19 ? '≤' : '<'} ${1 + (i + 1) / 4}`;
}

function MeanHistogram({ bins, count }) {
  const peak = Math.max(1, ...bins);
  const step = Math.ceil(peak / 4);
  const ceiling = Math.ceil(peak / step) * step;
  const ticks = Array.from({ length: ceiling / step + 1 }, (_, i) => i * step);
  const centre = `${(populationMean - 1) * 20}%`;

  return (
    <div className="rounded-md bg-neutral-900 px-3 py-4 text-sm tabular-nums text-neutral-300">
      <div className="mb-8 flex flex-wrap justify-between gap-x-2">
        <span>Count</span>
        <span>{count} {count === 1 ? 'sample' : 'samples'}</span>
      </div>
      <div
        role="img"
        aria-label={count
          ? `Distribution of ${count} sample ${count === 1 ? 'mean' : 'means'}. The dashed line marks the population mean near ${populationMean.toFixed(3)}. Exact counts are available below.`
          : 'No samples yet. Draw a sample to see its mean.'}
        className="relative ml-10 mr-2 h-40"
      >
        {ticks.map(tick => (
          <div key={tick} style={{ bottom: `${tick / ceiling * 100}%` }} className="absolute w-full border-t border-neutral-700">
            <span className="absolute right-full mr-2 -translate-y-1/2 text-xs">{tick}</span>
          </div>
        ))}
        <div className="absolute inset-0 flex items-end gap-px">
          {bins.map((frequency, i) => (
            <div
              key={i}
              title={`${intervalText(i)} · ${frequency}`}
              style={{ height: `${100 * frequency / ceiling}%`, background: colors.chart.primary }}
              className="flex-1"
            />
          ))}
        </div>
        <div style={{ left: centre }} className="absolute inset-y-0 border-l-2 border-dashed border-yellow-400">
          <span className="absolute -top-6 -translate-x-1/2 whitespace-nowrap text-xs text-yellow-300">μ ≈ {populationMean.toFixed(3)}</span>
        </div>
        {[1, 2, 3, 4, 5, 6].map(value => (
          <span key={value} style={{ left: `${20 * (value - 1)}%` }} className="absolute top-full mt-1 -translate-x-1/2">{value}</span>
        ))}
      </div>
      <p className="mt-7 text-center">Sample mean</p>
      {count > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer py-2 text-teal-300">View exact counts</summary>
          <table className="w-full text-left">
            <caption className="sr-only">Number of sample means in each interval</caption>
            <thead><tr><th scope="col">Interval</th><th scope="col" className="text-right">Count</th></tr></thead>
            <tbody>
              {bins.map((frequency, i) => (
                <tr key={i} className="border-t border-neutral-700">
                  <th scope="row" className="py-1 font-normal">{intervalText(i)}</th>
                  <td className="text-right">{frequency}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  );
}

export default function SamplingDistributionsInteractive({ onBack }) {
  const [population] = useState(() => drawPositions(dice.length).map(index => dice[index]));
  const [sampleSize, setSampleSize] = useState(4);
  const [run, setRun] = useState(emptyRun);
  const [running, setRunning] = useState(false);
  const values = run.last.map(index => population[index]);
  const se = standardError(sampleSize);
  const observedSD = run.count > 1 ? Math.sqrt(run.sumOfSquares / (run.count - 1)) : null;

  const draw = useCallback((amount = 1) => {
    const means = [];
    let last;
    for (let i = 0; i < amount; i++) {
      last = drawPositions(sampleSize);
      means.push(last.reduce((sum, index) => sum + population[index], 0) / sampleSize);
    }
    setRun(previous => recordMeans(previous, means, last));
  }, [population, sampleSize]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => draw(), 1500);
    function pauseWhenHidden() {
      if (document.hidden) setRunning(false);
    }
    document.addEventListener('visibilitychange', pauseWhenHidden);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', pauseWhenHidden);
    };
  }, [draw, running]);

  function reset() {
    setRunning(false);
    setRun(emptyRun);
  }

  function toggleSampling() {
    if (!running) draw();
    setRunning(!running);
  }

  return (
    <>
      <Chapter4ReferenceSheet mode="floating" />
      <VisualizationContainer title="Sampling from 64 dice">
        <p className={typography.description}>
          Choose {sampleSize} distinct dice at random. Their values are fixed and may repeat.
          Record the mean and return the dice before drawing again. How much will the mean vary?
        </p>
        <div className="grid gap-6 lg:grid-cols-2">
          <VisualizationSection className="min-w-0 space-y-4">
            <h3 className={cn(typography.h3, 'flex items-center gap-2')}>
              <Users className="h-5 w-5" /> Population and sample
            </h3>
            <p className="text-sm text-neutral-300">
              The 64 values have mean μ ≈ {populationMean.toFixed(3)} and standard deviation σ ≈ {populationSD.toFixed(3)}.
            </p>
            <div className="mx-auto grid max-w-sm grid-cols-8 gap-1 rounded-lg bg-neutral-900 p-2" aria-hidden="true">
              {population.map((value, position) => (
                <span
                  key={position}
                  className={cn('grid aspect-square place-items-center rounded text-2xl leading-none sm:text-3xl',
                    run.last.includes(position) ? 'bg-teal-950 text-teal-200 ring-2 ring-teal-400' : 'bg-neutral-800 text-neutral-300')}
                >
                  {faces[value - 1]}
                </span>
              ))}
            </div>
            <div>
              <RangeSlider
                label="Dice per sample"
                value={sampleSize}
                min={2}
                max={16}
                step={1}
                disabled={running}
                className="flex-wrap [&>input]:order-last [&>input]:w-full [&>input]:basis-full [&>span]:ml-auto"
                onChange={value => { reset(); setSampleSize(value); }}
              />
              <p className="mt-1 text-xs text-neutral-400">
                {running ? 'Pause to change the sample size.' : 'Changing the sample size starts a new histogram.'}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button className="min-h-11" variant="outline" disabled={running} onClick={() => draw()}>Draw once</Button>
              <Button className="min-h-11" variant="outline" disabled={running} onClick={() => draw(30)}>Draw 30</Button>
              <div className="col-span-2 flex gap-2">
                <Button className="min-h-11 flex-1" onClick={toggleSampling} variant={running ? 'danger' : 'success'}>
                  {running ? <Pause /> : <Play />}
                  {running ? 'Pause Sampling' : run.count ? 'Resume Sampling' : 'Start Sampling'}
                </Button>
                <Button className="min-h-11 min-w-11" onClick={reset} variant="outline" size="icon" aria-label="Reset samples">
                  <RefreshCw />
                </Button>
              </div>
            </div>
            {run.count > 0 && (
              <div className="rounded-md bg-neutral-900 p-3 text-sm text-neutral-200">
                <p className="font-semibold text-teal-300">Latest sample · mean {run.lastMean.toFixed(3)}</p>
                <p className="mt-1 tabular-nums">({values.join(' + ')}) / {sampleSize} {Number(run.lastMean.toFixed(3)) === run.lastMean ? '=' : '≈'} {run.lastMean.toFixed(3)}</p>
              </div>
            )}
          </VisualizationSection>
          <VisualizationSection className="min-w-0 space-y-4">
            <h3 className={cn(typography.h3, 'flex items-center gap-2')}>
              <BarChart3 className="h-5 w-5" /> Distribution of sample means
            </h3>
            <p className="text-sm text-neutral-300">
              The sampling distribution gives the probability of each possible mean for {sampleSize} dice.
              The histogram estimates its shape by counting the means you draw.
            </p>
            <MeanHistogram bins={run.bins} count={run.count} />
            <dl className="grid grid-cols-2 gap-3 text-sm tabular-nums">
              <div className="flex flex-col justify-between">
                <dt className="text-neutral-300">Mean of the sample means</dt>
                <dd className="mt-1 font-mono text-teal-300">{run.count ? run.mean.toFixed(3) : '—'}</dd>
              </div>
              <div className="flex flex-col justify-between">
                <dt className="text-neutral-300">Observed standard deviation</dt>
                <dd className="mt-1 font-mono text-teal-300">{observedSD === null ? '—' : observedSD.toFixed(3)}</dd>
              </div>
            </dl>
            <div className="space-y-2 rounded-lg bg-neutral-900 p-4 text-sm text-neutral-300">
              <h4 className="font-semibold text-white">How much spread should we expect?</h4>
              <p>The standard error is the standard deviation of the sampling distribution. For {sampleSize} dice it is about <strong className="text-yellow-300">{se.toFixed(3)}</strong>.</p>
              <p>Draw 30 samples. Compare the observed spread with this prediction. What changes if you draw 30 more?</p>
              <details>
                <summary className="cursor-pointer py-2 font-medium text-teal-300">Why the formula changes without replacement</summary>
                <p>Drawing a die removes it from that sample’s remaining choices. This reduces the spread of the mean.</p>
                <p className="my-2 font-mono">SE = (σ / √n) × √((64 − n) / 63)</p>
                <p>Here σ uses all 64 dice, with variance calculated by dividing by 64. If you took all 64, every sample would have the same mean and the standard error would be zero.</p>
              </details>
            </div>
            {run.count >= 30 && (
              <div className="space-y-3 text-sm text-neutral-300">
                <p>At a fixed sample size, more repetitions give a clearer picture of the same distribution. It can still have gaps or look skewed.</p>
                <p>Compare 2 dice with 16. Which gives a tighter cluster of means? Which values can a mean of two dice take?</p>
                {onBack && <Button variant="outline" className="min-h-11" onClick={onBack}>Choose another activity</Button>}
              </div>
            )}
          </VisualizationSection>
        </div>
      </VisualizationContainer>
    </>
  );
}
