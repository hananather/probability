export function emptyRuns(n) {
  return { counts: Array(n + 1).fill(0), total: 0, recent: [], last: [] };
}

// A run is n independent flips, and increments exactly one column. Keep
// frequencies for every run, but only the last run needs individual flips.
export function simulateRuns(n, p, count, random = Math.random) {
  const batch = emptyRuns(n);
  for (let i = 0; i < count; i++) {
    let heads = 0;
    for (let j = 0; j < n; j++) {
      const head = random() < p;
      if (head) heads++;
      if (i === count - 1) batch.last.push(head);
    }
    batch.counts[heads]++;
    if (i >= count - 10) batch.recent.push(heads);
  }
  batch.total = count;
  return batch;
}

export function combineRuns(previous, batch) {
  return {
    counts: previous.counts.map((count, i) => count + batch.counts[i]),
    total: previous.total + batch.total,
    recent: [...previous.recent, ...batch.recent].slice(-10),
    last: batch.last,
  };
}

export function observedMoments({ counts, total }) {
  if (!total) return null;
  const mean = counts.reduce((sum, count, k) => sum + count * k, 0) / total;
  const variance = counts.reduce((sum, count, k) => sum + count * (k - mean) ** 2, 0) / total;
  return { mean, variance };
}
