import { fitLine } from '../map/models';

function fraction(seed) {
  const value = Math.sin(seed) * 10000;
  return value - Math.floor(value);
}
const points = Array.from({ length: 20 }, (_, i) => {
  const x = fraction(i * 1.7) * 200 + 50;
  return { x, y: 0.5 * x + (fraction(i * 2.9) - 0.5) * 40 + 50 };
});
const { slope, intercept, r2 } = fitLine(points);
const sx = v => 40 + (v - 50) * 1.2;
const sy = v => 215 - v;
const fitted = x => sy(intercept + slope * x);

export default function Ch7Regression() {
  return (
    <svg viewBox="0 0 320 174">
      <text className="fig-result" x="74" y="34">R² = {r2.toFixed(2)}</text>
      <path d={`M40 ${fitted(50)} L280 ${fitted(250)}`} className="ink-trace" pathLength="1" stroke="currentColor" strokeWidth="2.2" />
      {points.map(({ x, y }, i) => (
        <g key={i}>
          <path d={`M${sx(x)} ${fitted(x)}V${sy(y)}`} stroke="#e7e6dc" strokeDasharray="2 2" className="fig-result" />
          <circle cx={sx(x)} cy={sy(y)} className="regression-point" r="4.35" fill="#f5b783" stroke="#151817" />
        </g>
      ))}
    </svg>
  );
}
