// Repeated intervals at the same confidence level can miss the true value.
const centre = 160;
const intervals = [[94, 180], [120, 221], [76, 182], [176, 263], [118, 203]];

export default function Ch5Confidence() {
  return (
    <svg viewBox="0 0 320 174">
      <text x={centre} y="18">True mean</text>
      <path d="M160 26V163" stroke="#e2e5e1" strokeWidth="1.35" strokeDasharray="4 4" />
      {intervals.map(([lo, hi], index) => {
        const covers = lo <= centre && centre <= hi;
        const middle = (hi + lo) / 2, width = (hi - lo) / 2;
        return (
          <g key={index} transform={`translate(${middle} ${39 + 28 * index})`}
            color={covers ? '#ffc696' : '#ff8178'} style={{ '--wait': index * 90 + 'ms' }}>
            <path d={`M${-width} 0H${width}`} fill="none" stroke="currentColor" strokeWidth="2"
              opacity=".48" strokeDasharray={covers ? undefined : '5 4'} />
            <g className="interval-span">
              <path d={`M${-width} 0H${width}`} fill="none" stroke="currentColor" strokeWidth="2.5"
                strokeDasharray={covers ? undefined : '5 4'} />
              <path d={`M${-width} -6v12M${width} -6v12`} stroke="currentColor" strokeWidth="2" />
            </g>
            <circle r="4.3" fill="currentColor" />
            {!covers && <text className="interval-miss" x={width + 28} y="5">Miss</text>}
          </g>
        );
      })}
    </svg>
  );
}
