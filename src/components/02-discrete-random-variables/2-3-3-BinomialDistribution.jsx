'use client';

import React, { useId, useMemo, useRef, useState } from 'react';
import { useMathJax } from '@/hooks/useMathJax';
import { binomialPMF, binomialStats } from '@/utils/distributions';
import { emptyRuns, simulateRuns, combineRuns, observedMoments } from '@/lib/statistics/coinRuns';
import CoinPlot, { percent } from './CoinPlot';
import styles from '../shared/LessonPlot.module.css';

const formulas = [
  ['Probability of k heads', 'P(X = k) = \\binom{n}{k} p^k (1-p)^{n-k}'],
  ['Expected value', 'E[X] = np'],
  ['Variance', '\\text{Var}(X) = np(1-p)'],
  ['Standard deviation', '\\sigma = \\sqrt{np(1-p)}'],
];

const BinomialConceptsCard = React.memo(function BinomialConceptsCard() {
  const contentRef = useRef(null);
  useMathJax(contentRef, []);
  return (
    <section ref={contentRef} className="p-4 sm:p-6 rounded-lg bg-neutral-800">
      <h2 className="text-xl font-semibold text-white mb-4">Binomial Distribution Concepts</h2>
      <div className="grid gap-5 md:grid-cols-2">
        {formulas.map(([label, tex]) => (
          <div key={label} className="min-w-0">
            <h3 className="mb-1 text-neutral-300">{label}</h3>
            <div className="text-teal-300 overflow-x-auto py-1">
              <span dangerouslySetInnerHTML={{ __html: `\\(${tex}\\)` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
});

function RunSummary({ results, model, theory }) {
  const stats = observedMoments(results);
  return (
    <div className={styles.note}>
      <p role="status" aria-atomic="true">
        {stats ? (
          <>
            <strong className={styles.gold}>Last run</strong>{' '}
            {results.recent.at(-1)} {results.recent.at(-1) === 1 ? 'head' : 'heads'} in {results.last.length} {results.last.length === 1 ? 'flip' : 'flips'}.
            {' '}<strong>{results.total.toLocaleString('en-US')}</strong> {results.total === 1 ? 'run' : 'runs'} recorded.
          </>
        ) : <>One run gives one count. Which count do you expect to see most often?</>}
      </p>
      {stats && <p className={`${styles.subtle} mt-1`}>
        {results.total > 1 && <>Recent head counts, oldest first · {results.recent.join(', ')}</>}
        {results.total === 1 && 'With just one run, all the observed frequency sits in one column. Try a batch.'}
      </p>}
      <table className="w-full text-right text-sm my-3">
        <thead><tr>
          <th className="text-left py-1" scope="col">Heads per run</th>
          <th scope="col" className={styles.violet}>Model</th>
          <th scope="col" className={styles.mint}>Observed</th>
        </tr></thead>
        <tbody>
          {['Mean', 'Variance', 'Std. deviation'].map((label, i) => {
            const value = row => [row.mean, row.variance, Math.sqrt(row.variance)][i].toFixed(2);
            return (
              <tr key={label}>
                <th className="font-normal text-left py-1" scope="row">{label}</th>
                <td>{value(theory)}</td>
                <td>{stats ? value(stats) : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <details>
        <summary className="cursor-pointer text-teal-200 py-1">All outcomes and frequencies</summary>
        <p className={styles.subtle}>Observed variance describes all recorded runs, using the number of runs as the divisor.</p>
        <table className="w-full text-right text-sm my-2">
          <thead><tr>
            <th className="text-left" scope="col">Heads</th>
            <th scope="col">Model</th>
            <th scope="col">Runs</th>
            <th scope="col">Observed</th>
          </tr></thead>
          <tbody>
            {model.map((prob, k) => (
              <tr key={k}>
                <th scope="row" className="text-left font-normal py-1">{k}</th>
                <td>{percent(prob)}</td><td>{results.counts[k]}</td>
                <td>{stats ? percent(results.counts[k] / results.total) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

export default function BinomialDistribution() {
  const [{ n, p }, setParameters] = useState({ n: 10, p: 0.5 });
  const [results, setResults] = useState(() => emptyRuns(10));
  const [inspect, setInspect] = useState(5);
  const [amount, setAmount] = useState('100');
  const id = useId();
  const count = Number(amount);
  const valid = Number.isInteger(count) && count >= 1 && count <= 10000;
  const theory = binomialStats(n, p);
  const model = useMemo(() => Array.from({ length: n + 1 }, (_, k) => binomialPMF(k, n, p)), [n, p]);

  function reset(nextN, nextP) {
    setParameters({ n: nextN, p: nextP });
    setResults(emptyRuns(nextN));
    setInspect(binomialStats(nextN, nextP).mode);
  }

  function run(times) {
    const batch = simulateRuns(n, p, times);
    setResults(old => combineRuns(old, batch));
    setInspect(batch.recent.at(-1));
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white">Binomial Distribution Explorer</h1>
      <section className={styles.lab} aria-label="Coin flip experiment">
        <h2 className={styles.question}>How many heads will you get in {n} {n === 1 ? 'flip' : 'flips'}?</h2>
        <p className={styles.prompt}>
          Each flip is independent and has the same chance of heads. Try one run, then compare
          many runs with the binomial model.
        </p>
        <div className={styles.pair}>
          <CoinPlot model={model} results={results} inspect={inspect} setInspect={setInspect} />
          <div className={styles.stack}>
            <div>
              <div className={styles.between}>
                <label htmlFor={id + 'n'}>Flips per run (n)</label><strong className={styles.mint}>{n}</strong>
              </div>
              <input id={id + 'n'} type="range" min="1" max="50" step="1" value={n}
                onChange={event => reset(event.target.valueAsNumber, p)} />
              <div className={styles.between}>
                <label htmlFor={id + 'p'}>Chance of heads (p)</label>
                <strong className={styles.mint}>{p.toFixed(2)}</strong>
              </div>
              <input id={id + 'p'} type="range" min="0" max="1" step="0.01" value={p}
                onChange={event => reset(n, event.target.valueAsNumber)} />
              <p className={styles.subtle}>Changing either value clears the runs.</p>
            </div>
            <button type="button" className={styles.primary} onClick={() => run(1)}>One run</button>
            <div>
              <div className={styles.between}>
                <label htmlFor={id + 'count'}>Runs per batch</label>
                <input id={id + 'count'} type="number" inputMode="numeric" min="1" max="10000" step="1"
                  value={amount} onChange={e => setAmount(e.target.value)}
                  aria-invalid={!valid} aria-describedby={valid ? undefined : id + 'warning'} />
              </div>
              {!valid && <p className={styles.error} id={id + 'warning'} role="alert">Use a whole number from 1 to 10,000.</p>}
              <div className={`${styles.equal} mt-2`}>
                <button type="button" disabled={!valid} onClick={() => run(count)}>
                  {valid ? `Run ${count} ${count === 1 ? 'time' : 'times'}` : 'Run batch'}
                </button>
                <button type="button" disabled={!results.total} onClick={() => reset(n, p)}>Reset</button>
              </div>
            </div>
          </div>
        </div>
        <RunSummary results={results} model={model} theory={theory} />
      </section>
      <BinomialConceptsCard />
    </div>
  );
}
