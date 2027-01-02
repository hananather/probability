import jStat from 'jstat';

// One reproducible set of simulated measurement errors. Regrouping the same
// readings isolates the effect of bin width from ordinary sampling noise.
function simulateReadings() {
  let seed = 13;
  const uniform = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  return Array.from({ length: 1000 }, () =>
    0.5 * Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform()));
}

export const readings = simulateReadings();

export function histogram(size, data = readings) {
  const width = 4 / size;
  const edge = i => (4 * i - 2 * size) / size;
  const bins = Array.from({ length: size }, (_, index) => ({
    left: edge(index), right: edge(index + 1), count: 0,
  }));
  for (const value of data) {
    // Compare with the stored boundaries so a value exactly on an edge
    // goes right, except for the final closed endpoint.
    let lo = 0, hi = size - 1;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (value < bins[mid].right) hi = mid;
      else lo = mid + 1;
    }
    bins[lo].count += 1;
  }
  return bins.map(bin => ({ ...bin, height: bin.count / (data.length * width) }));
}

export function intervalStats(lower, upper) {
  const count = readings.filter(value => lower <= value && value <= upper).length;
  const probability = jStat.normal.cdf(upper, 0, 0.5) - jStat.normal.cdf(lower, 0, 0.5);
  return { count, fraction: count / readings.length, probability };
}

// Split on every old and new edge. Interpolating the two densities on this
// common partition preserves the area, including mid-transition reversals.
export function alignBins(from, to) {
  const parts = [];
  let i = 0, j = 0;
  while (i < from.length && j < to.length) {
    const a = from[i], b = to[j];
    const right = Math.min(a.right, b.right);
    parts.push({ left: Math.max(a.left, b.left), right, from: a.height, to: b.height });
    if (a.right <= right) i++;
    if (b.right <= right) j++;
  }
  return parts;
}
