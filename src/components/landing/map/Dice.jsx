import { memo, useCallback, useId, useRef, useState } from 'react';
import { ChartNoAxesColumn, Dices, Grid2x2 } from 'lucide-react';
import { countPairs, faces, pairs, position, sums } from './models';
import { useMovement } from '@/hooks/useLabMotion';
import { Die } from './Die';

const dots = [[], [4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const PipDefs = memo(function PipDefs({ id }) {
  return <defs>{faces.map(n => (
    <g key={n} id={id + n}>
      {dots[n].map(i => <circle key={i} cx={(i % 3 - 1) * 5.35} cy={(Math.floor(i / 3) - 1) * 5.35} r={2.05} />)}
    </g>
  ))}</defs>;
});

function Tiles({ grid, target, tail, motion, setPair, current }) {
  const id = 'pips' + useId().replace(/:/g, '');
  const tiles = useRef(null);
  const phase = useRef(Number(grid));
  const start = useRef(0);
  const draw = useCallback((t, api) => {
    if (t === 0) start.current = phase.current;
    phase.current = start.current + t * (Number(grid) - start.current);
    pairs.forEach((pair, i) => {
      const { a, b } = pair;
      const [x, y] = api ? [api.tile(a, b, phase.current, 0), api.tile(a, b, phase.current, 1)] : position(pair, grid);
      tiles.current.children[i].setAttribute('transform', `translate(${x} ${y})`);
    });
  }, [grid]);
  useMovement(motion, 540, draw);

  const ways = countPairs(target, false);
  const x = 25 + (target - 2) * 50;
  const y = 258 - (ways - 1) * 37 - 23;
  const labelX = target <= 7 ? 102 : 448;
  const leader = target === 7
    ? 'M143 29 Q251 25 275 50'
    : `M${labelX} 46 Q${x} 51 ${x} ${y}`;
  return (
    <svg viewBox="0 0 550 286" className="cm-tiles" aria-hidden="true">
      <PipDefs id={id} />
      {grid ? <g className="cm-axes">
        {faces.map(n => <g key={n}>
          <use href={`#${id}${n}`} x={165 + 50 * (n - 1)} y="31" fill="var(--accent)" />
          <use href={`#${id}${n}`} x="115" y={73 + 37 * (n - 1)} fill="#e9e9e0" />
        </g>)}
        <text x="103" y="34" fill="#e9e9e0" textAnchor="end">Die 1</text>
        <text x="453" y="35" fill="currentColor">Die 2</text>
        <path d="M135 46H444 M135 46V276" fill="none" stroke="#535955" />
      </g> : <g className="cm-axes">
        <path d="M0 281H550" stroke="#525956" />
        {!tail && <g>
          <path d={leader}
            fill="none" stroke="currentColor" strokeWidth="1.4" />
          <circle cx={x} cy={y} r="3" fill="currentColor" />
          <text x={labelX} y="35" textAnchor="middle" fill="currentColor">
            {ways} {ways === 1 ? 'way' : 'ways'}
          </text>
        </g>}
      </g>}
      <g ref={tiles}>
        {pairs.map((pair, i) => {
          const { a, b, sum } = pair;
          const active = tail ? sum >= target : sum === target;
          const chosen = !tail && current.a === a && current.b === b;
          const [left, top] = position(pair, grid);
          return (
            <g key={i} transform={`translate(${left} ${top})`}
              className={`cm-tile${active ? ' cm-hit' : ''}${chosen ? ' cm-chosen' : ''}`}
              onClick={() => setPair(pair)}>
              <rect x="-22" y="-15" width="44" height="30" rx="5" />
              <use x="-10.7" href={`#${id}${a}`} />
              <path d="M0 -9V9" />
              <use x="10.7" href={`#${id}${b}`} />
            </g>
          );
        })}
      </g>
    </svg>
  );
}

export default function Dice({ tail, motion }) {
  const [pair, setPair] = useState(pairs[10]);
  const [roll, setRoll] = useState(0);
  const [grid, setGrid] = useState(false);
  const target = pair.sum;
  const count = countPairs(target, tail);
  function select(sum) {
    const low = Math.max(1, sum - 6);
    const high = Math.min(6, sum - 1);
    const a = target === sum && !tail ? (pair.a === high ? low : pair.a + 1) : Math.floor(sum / 2);
    setPair({ a, b: sum - a, sum });
  }
  function toss() {
    setPair(pairs[Math.floor(36 * Math.random())]);
    setRoll(n => n + 1);
  }
  return (
    <div className="cm-demo">
      <div className="cm-story">
        <h2>{tail ? 'What counts as a high roll?' : 'Why is 7 more likely than 12?'}</h2>
        <p>{tail
          ? 'Add the scores on two independent fair dice. The cutoff counts, along with every sum above it.'
          : 'Two fair dice roll independently. Each tile shows one of the 36 equally likely pairs.'}</p>
        {tail ? <div className="cm-large-number"><span>Sum of at least</span> {target}</div>
          : <button type="button" className="cm-throw" onClick={toss}>
            <span className="cm-objects" aria-hidden="true">
              <Die value={pair.a} roll={roll} motion={motion} />
              <span aria-hidden="true">+</span>
              <Die value={pair.b} roll={roll} motion={motion} second />
            </span>
            <span className="lab-action cm-roll">
              <Dices size={18} aria-hidden="true" /> Roll dice
            </span>
          </button>}
        <output className="cm-answer" aria-live="polite" aria-atomic="true">
          {!tail && <span className="sr-only">Dice show {pair.a} and {pair.b}. </span>}
          <b>{(100 * count / 36).toFixed(1)}%</b>{' '}
          <span>{count} of 36 pairs {count === 1 ? 'adds' : 'add'} up to {target}{tail ? ' or more' : ''}.</span>
        </output>
      </div>
      <div className="cm-figure">
        <div role="group" aria-label="Arrange the pairs" className="cm-view">
          <button type="button" aria-pressed={!grid} onClick={() => setGrid(false)}>
            <ChartNoAxesColumn size={16} aria-hidden="true" /> By sum
          </button>
          <button type="button" aria-pressed={grid} onClick={() => setGrid(true)}>
            <Grid2x2 size={15} aria-hidden="true" /> By pair
          </button>
        </div>
        <Tiles {...{ grid, target, tail, motion, setPair, current: pair }} />
        <div className="cm-sums" role="group" aria-label={tail ? 'Minimum sum' : 'Select a sum'}>
          {sums.map(sum => (
            <button type="button" key={sum} aria-pressed={target === sum}
              aria-label={tail ? `At least ${sum}` : `Sum ${sum}`}
              onClick={() => select(sum)}>{sum}</button>
          ))}
        </div>
        <p className="cm-note">{grid ? 'Rows show the first die. Columns show the second.' :
          tail ? (target === 12 ? 'If the cutoff drops to 11, which pairs join in?' : `Raise the cutoff to ${target + 1}. Which pairs drop out?`) :
            target === 7 || target === 12 ? 'Each face has a partner for 7. Only two sixes make 12.' :
              target === 2 ? 'Only two ones make 2. Which other sum has just one pair?' :
              `${pair.a} + ${pair.b} = ${target}. Can you find the other ${count === 2 ? 'pair' : 'pairs'}?`}</p>
      </div>
    </div>
  );
}
