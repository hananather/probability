// Each position represents a distinct die. Dice with equal values can be drawn together.
export const dice = [15, 12, 10, 10, 12, 5].flatMap((count, face) => Array(count).fill(face + 1));
export const populationMean = dice.reduce((sum, value) => sum + value, 0) / dice.length;
export const populationSD = Math.sqrt(
  dice.reduce((sum, value) => sum + (value - populationMean) ** 2, 0) / dice.length,
);

export function standardError(n) {
  // The population variance above uses N. The correction therefore uses N - 1.
  return populationSD * Math.sqrt((dice.length - n) / ((dice.length - 1) * n));
}

export function drawPositions(size) {
  const positions = dice.map((_, i) => i);
  // A partial Fisher–Yates shuffle draws without replacement in a bounded number of steps.
  for (let i = 0; i < size; i++) {
    const j = i + Math.floor(Math.random() * (positions.length - i));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  return positions.slice(0, size);
}

export const emptyRun = {
  count: 0, mean: 0, sumOfSquares: 0, bins: Array(20).fill(0), last: [], lastMean: null,
};

// Keep only the latest draw, running moments and bin counts, even in a long session.
export function recordMeans(run, means, last) {
  const bins = [...run.bins];
  let { count, mean, sumOfSquares } = run;
  for (const value of means) {
    // Quarter-point bins from 1 to 6, with the final right endpoint included.
    bins[Math.min(bins.length - 1, Math.floor((value - 1) * 4))]++;
    const delta = value - mean;
    count++;
    mean += delta / count;
    sumOfSquares += delta * (value - mean);
  }
  return { count, mean, sumOfSquares, bins, last, lastMean: means.at(-1) };
}
