// Two fixed samples from the same population. Horizontal position represents
// the measured value. The vertical spread separates similar observations.
const population = Array.from({ length: 50 }, (_, i) => ({
  x: 31 + 28 * (i % 10) + ((i * 11) % 9),
  y: 45 + 24 * Math.floor(i / 10) + ((i * 5) % 11),
}));
const sets = [
  [0, 4, 6, 13, 15, 22, 23, 25, 34, 38, 42, 47],
  [2, 4, 8, 9, 13, 16, 18, 25, 29, 37, 42, 46],
];
const means = sets.map(indices => indices.reduce((sum, i) => sum + population[i].x, 0) / indices.length);

export default function Ch4Sampling({ isActive }) {
  const index = isActive ? 1 : 0;
  const mean = means[index];
  return (
    <svg viewBox="0 0 320 174">
      {population.map(({ x, y }, i) => <circle key={i} cx={x} cy={y} r="3" fill="#606965" />)}
      {sets[index].map((i, j) => {
        const { x, y } = population[i];
        return (
          <g key={i} style={{ '--wait': j * 26 + 'ms' }}>
            <path className="sample-guide" d={`M${x} ${y}H${mean}`} pathLength="1"
              stroke="currentColor" opacity=".22" fill="none" />
            <circle className="sample-dot" cx={x} cy={y} r="5.1" fill="currentColor" />
          </g>
        );
      })}
      <g className="sample-mean" style={{ transform: `translateX(${mean}px)` }}>
        <path d="M0 30V160" stroke="#eee9de" strokeDasharray="3 4" />
        <path d="M-4 27H4L0 33Z" fill="#eee9de" />
        <text x="0" y="18">Sample mean</text>
      </g>
    </svg>
  );
}
