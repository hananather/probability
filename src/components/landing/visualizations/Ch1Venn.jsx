import { useId } from 'react';

const sets = [
  { x: 124, y: 62, label: 'A', tx: 100, ty: 54, color: '#75eac4' },
  { x: 196, y: 62, label: 'B', tx: 220, ty: 54, color: '#8fc2fb' },
  { x: 160, y: 113, label: 'C', tx: 160, ty: 144, color: '#f8c67f' },
];

export default function Ch1Venn() {
  const id = 'venn' + useId().replace(/:/g, '');
  const circle = i => <circle cx={sets[i].x} cy={sets[i].y} r="52" />;
  return (
    <svg viewBox="0 0 320 174">
      <defs>
        <clipPath id={id + 'a'}>{circle(0)}</clipPath>
        <clipPath id={id + 'b'}>{circle(1)}</clipPath>
      </defs>
      {sets.map(({ x, y, label, tx, ty, color }, i) => (
        <g key={label}>
          <circle cx={x} cy={y} r="52" fill={color} fillOpacity=".09" stroke={color} strokeOpacity=".25" />
          <circle cx={x} cy={y} r="52" fill="none" stroke={color} strokeWidth="1.65" pathLength="1"
            className="ink-trace" style={{ '--wait': i * 90 + 'ms' }} />
          <text x={tx} y={ty}>{label}</text>
        </g>
      ))}
      <g clipPath={`url(#${id}a)`}><g clipPath={`url(#${id}b)`} fill="currentColor" className="fig-result">{circle(2)}</g></g>
      <g className="fig-result">
        <path d="M160 76 Q100 83 56 118" fill="none" stroke="currentColor" />
        <circle cx="160" cy="76" r="2.1" fill="#10221a" />
        <text x="48" y="135">All three</text>
      </g>
    </svg>
  );
}
