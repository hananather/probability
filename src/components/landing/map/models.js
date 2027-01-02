export const faces = [1, 2, 3, 4, 5, 6];
export const sums = Array.from({ length: 11 }, (_, i) => i + 2);
export const pairs = faces.flatMap(a => faces.map(b => ({ a, b, sum: a + b })));

// Static endpoints are available before hydration or when Wasm is disabled.
export function position({ a, b, sum }, grid) {
  return grid
    ? [165 + (b - 1) * 50, 73 + (a - 1) * 37]
    : [25 + (sum - 2) * 50, 258 - (a - Math.max(1, sum - 6)) * 37];
}

export function countPairs(target, tail) {
  return pairs.filter(({ sum }) => tail ? sum >= target : sum === target).length;
}

// Integrate the density between -z and +z. The examples need only 0 ≤ z ≤ 3.
export function centralMass(z) {
  const intervals = 64;
  const step = z / intervals;
  const density = x => Math.exp(-0.5 * x * x);
  let sum = 1 + density(z);
  for (let i = 1; i < intervals; i++) sum += (i % 2 ? 4 : 2) * density(i * step);
  return 2 * step * sum / (3 * Math.sqrt(2 * Math.PI));
}

export function readingModel(chapter, value) {
  const n = chapter === 5 ? value : chapter === 6 ? 16 : 1;
  const spread = 4 / Math.sqrt(n);
  const limit = chapter === 5 ? 1 : value;
  const middle = centralMass(limit / spread);
  return { spread, limit, chance: chapter === 6 ? 1 - middle : middle };
}

export function fitLine(points) {
  const mean = v => v.reduce((s, x) => s + x, 0) / v.length;
  const mx = mean(points.map(p => p.x));
  const my = mean(points.map(p => p.y));
  let xx = 0, yy = 0, xy = 0;
  for (const { x, y } of points) {
    xx += (x - mx) ** 2;
    yy += (y - my) ** 2;
    xy += (x - mx) * (y - my);
  }
  const slope = xy / xx;
  return { slope, intercept: my - slope * mx, r2: xy * xy / (xx * yy) };
}

export function scoresModel(score) {
  const values = [50, 60, 75, 65, score];
  const points = values.map((y, i) => ({ x: i + 1, y }));
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const median = [...values].sort((a, b) => a - b)[2];
  return { points, mean, median, ...fitLine(points) };
}
