import jStat from 'jstat';

export function meanTest({ sampleData, mu0, sigma, alpha, hypothesisType }) {
  const n = sampleData.length;
  const sampleMean = sampleData.reduce((sum, value) => sum + value, 0) / n;
  const se = sigma / Math.sqrt(n);
  const zStat = (sampleMean - mu0) / se;
  const two = hypothesisType === 'two';
  const left = hypothesisType === 'left';
  const criticalValue = jStat.normal.inv(1 - (two ? alpha / 2 : alpha), 0, 1);
  const pValue = two
    ? 2 * jStat.normal.cdf(-Math.abs(zStat), 0, 1)
    : jStat.normal.cdf(left ? zStat : -zStat, 0, 1);

  // Invert the same test, including the direction of a one-sided alternative.
  const lower = two || !left ? sampleMean - criticalValue * se : -Infinity;
  const upper = two || left ? sampleMean + criticalValue * se : Infinity;
  const contains = lower <= mu0 && mu0 <= upper;
  return {
    n, sampleMean, se, zStat, criticalValue, pValue, rejectH0: pValue < alpha,
    confidenceInterval: { lower, upper, contains },
  };
}

export function intervalLabel({ lower, upper }) {
  const a = Number.isFinite(lower) ? '[' + lower.toFixed(3) : '(−∞';
  const b = Number.isFinite(upper) ? upper.toFixed(3) + ']' : '∞)';
  return a + ', ' + b;
}
