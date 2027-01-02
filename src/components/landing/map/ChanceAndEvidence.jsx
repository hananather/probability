import { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { Die } from './Die';
import { pairs } from './models';

// A fixed set of example observations keeps the initial illustration consistent.
// The final cell always corresponds to the two visible dice.
const example = [8, 6, 9, 4, 10, 5, 7, 8, 6, 9, 3, 7];

const expectation = pairs.reduce((sum, pair) => sum + pair.sum, 0) / pairs.length;

function Directions({ turn }) {
  return (
    <div className="directions" aria-hidden="true">
      <span>Predict</span>
      <svg viewBox="0 0 150 72" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 26 Q75 -8 146 26 m-12 4 12-4-4-12" stroke="var(--accent)" />
        <path d="M146 46 Q75 80 4 46 m12-4-12 4 4 12" stroke="#ffc265" />
        {turn > 0 && <circle key={turn} className="data-flight" r="4" fill="var(--accent)" />}
      </svg>
      <span>Infer</span>
    </div>
  );
}

export default function ChanceAndEvidence({ motion, rollButton }) {
  const [{ turn, totals, pair }, setRoll] = useState({ turn: 0, totals: example, pair: pairs[10] });
  const average = (totals.reduce((sum, n) => sum + n, 0) / totals.length).toFixed(2);
  function roll() {
    const next = pairs[Math.floor(Math.random() * pairs.length)];
    setRoll(prev => ({ turn: prev.turn + 1, totals: [...prev.totals.slice(1), next.sum], pair: next }));
  }

  return (
    <div className="course-idea">
      <h2>Could chance alone explain what we see?</h2>
      <p><strong>Probability</strong> asks what a model predicts.
        {' '}<strong>Statistics</strong> asks what data tell us about the model.</p>
      <div className="course-instrument">
        <button ref={rollButton} type="button" className="model-dice" onClick={roll} aria-label="Roll fair dice">
          <span className="instrument-label">Model</span>
          <span className="cm-objects">
            <Die value={pair.a} roll={turn} motion={motion} />
            <span aria-hidden="true">+</span>
            <Die value={pair.b} roll={turn} motion={motion} second />
          </span>
          <span className="roll-caption"><RotateCw size={14} aria-hidden="true" /> Roll fair dice</span>
        </button>
        <Directions turn={turn} />
        <div className="observations" aria-hidden="true">
          <span className="instrument-label">Data</span>
          <div className="roll-grid">
            {totals.map((value, i) => <span key={turn + i} data-new={turn && i === totals.length - 1 || undefined}>{value}</span>)}
          </div>
          <span className="roll-caption">{turn ? `${pair.a} + ${pair.b} = ${pair.sum}` : 'Example totals'}</span>
        </div>
        {turn > 0 && (
          <div className="sample-check" aria-hidden="true">
            <span>Expected per roll <b>{expectation}</b></span>
            <span>Mean of 12 shown <b>{average}</b></span>
          </div>
        )}
        <output className="sr-only" aria-atomic="true">
          Two independent fair dice. {pair.a} and {pair.b} give {pair.sum}. Twelve sample totals in order, {totals.join(', ')}.
          {turn > 0 && `The expected total per roll is ${expectation}. The mean of these twelve totals is ${average}.`}
        </output>
      </div>
    </div>
  );
}
