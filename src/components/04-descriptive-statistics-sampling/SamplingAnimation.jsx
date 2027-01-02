'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import styles from './SamplingAnimation.module.css';

const population = [40, 50, 60, 70, 80];
const size = 5;
const total = population.length ** size;
const example = [50, 70, 60, 50, 50];
const average = values => values.reduce((sum, value) => sum + value, 0) / values.length;

// Count ordered samples by sum. Each partial sample has one extension
// for each card because the card goes back before the next draw.
function distribution() {
  let sums = new Map([[0, 1]]);
  for (let draw = 0; draw < size; draw++) {
    const next = new Map();
    for (const [partial, count] of sums) {
      for (const value of population) {
        const sum = partial + value;
        next.set(sum, (next.get(sum) ?? 0) + count);
      }
    }
    sums = next;
  }
  return Array.from(sums, ([sum, count]) => ({ mean: sum / size, count })).sort((a, b) => a.mean - b.mean);
}

const bars = distribution();
const peak = bars.reduce((a, b) => b.count > a.count ? b : a);
const scale = 0.32;
const x = i => 43 + 16 * i;
const y = count => 148 - count * scale;

function MeanDistribution({ current, turn }) {
  return (
    <svg className={styles.plot} viewBox="-10 0 402 182" role="img"
      aria-label={`Counts of ordered samples by mean. The most common mean is ${peak.mean}, with ${peak.count} of ${total} samples. Highlighted mean ${current}.`}>
      {[0, 200, 400].map(count => (
        <g key={count}>
          <text x="30" y={y(count) + 4} textAnchor="end">{count}</text>
          <path d={`M34 ${y(count)} H372`} stroke={count === 0 ? '#b6c1d1' : '#344256'} />
        </g>
      ))}
      {bars.map(({ mean, count }, i) => (
        <g key={mean} data-mean={mean}>
          <rect x={x(i) - 6} y={y(count)} width="12" height={count * scale}
            fill={current === mean ? '#72e6cf' : '#a28af4'} />
          {mean % 10 === 0 && <text x={x(i)} y="169" textAnchor="middle">{mean}</text>}
          {current === mean && (
            <path key={turn} className={styles.marker}
              d={`M${x(i) - 6} ${y(count) - 13} h12 l-6 9 Z`} fill="#72e6cf" />
          )}
        </g>
      ))}
    </svg>
  );
}

export default function SamplingAnimation() {
  const [{ sample, turn }, setDraw] = useState({ sample: example, turn: 0 });
  const mean = average(sample);
  const { count } = bars.find(bar => bar.mean === mean);

  function draw() {
    const next = Array.from({ length: size }, () => population[Math.floor(Math.random() * population.length)]);
    setDraw(previous => ({ sample: next, turn: previous.turn + 1 }));
  }

  return (
    <section className={styles.figure} aria-labelledby="sample-means-title">
      <h2 id="sample-means-title">Which sample means are most likely?</h2>
      <p>Draw a card at random and put it back. After five draws, where does the sample mean fall?</p>
      <div className={styles.experiment}>
        <div className={styles.draw}>
          <div>Population</div>
          <div className={styles.cards}>{population.map(value => <span key={value}>{value}</span>)}</div>
          <div>{turn ? 'Your sample' : 'Example sample'}</div>
          <div className={styles.cards} key={turn} data-sample="">
            {sample.map((value, i) => <span key={i} style={{ '--delay': i * 45 + 'ms' }}>{value}</span>)}
          </div>
          <button type="button" onClick={draw}>
            <RefreshCw size={16} aria-hidden="true" /> Draw five cards
          </button>
        </div>
        <div className={styles.distribution}>
          <div>Number of samples for each mean</div>
          <MeanDistribution current={mean} turn={turn} />
          <output aria-atomic="true">
            <span className="sr-only">Sample values {sample.join(', ')}. </span>
            <strong>Mean {mean}</strong>{' · '}{count} of {total.toLocaleString('en-US')} ordered samples ({(100 * count / total).toFixed(2)}%)
          </output>
        </div>
      </div>
    </section>
  );
}
