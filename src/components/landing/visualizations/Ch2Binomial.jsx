import { useId } from 'react';

// Number of sequences giving k heads in ten independent, fair tosses.
const counts = [1, 10, 45, 120, 210, 252, 210, 120, 45, 10, 1];
const peak = (100 * counts[5] / 2 ** 10).toFixed(1);

export default function Ch2Binomial() {
  const id = 'binomial' + useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 320 174">
      <defs>
        <pattern id={id} patternUnits="userSpaceOnUse" width="4" height="4">
          <circle cx="2" cy="2" r="1.1" fill="#cce8ff" />
        </pattern>
      </defs>
      <path d="M25 137H295" stroke="#808985" strokeWidth="1.2" />
      {counts.map((count, k) => (
        <g key={k} transform={`translate(${40 + 24 * k} 137)`}>
          <rect x="-9" y={-count * .44} width="18" height={count * .44} rx={Math.min(count / 5, 2)}
            fill="currentColor" opacity=".16" />
          <g className="bin-bar" style={{ '--wait': Math.abs(5 - k) * 54 + 'ms' }}>
            <rect x="-9" y={-count * .44} width="18" height={count * .44} rx={Math.min(count / 5, 2)}
              fill="currentColor" opacity={k === 5 ? 1 : .48} />
            {k !== 5 && <rect x="-9" y={-count * .44} width="18" height={count * .44} fill={`url(#${id})`} />}
          </g>
          <text x="0" y="17">{k}</text>
        </g>
      ))}
      <g className="fig-result">
        <path d="M160 22 Q187 8 223 19" fill="none" stroke="currentColor" strokeWidth="1.25" />
        <text x="252" y="24">{peak}%</text>
      </g>
      <text x="160" y="173">Heads in 10 tosses</text>
    </svg>
  );
}
