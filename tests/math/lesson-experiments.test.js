import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { emptyRuns, combineRuns, observedMoments, simulateRuns } from '@/lib/statistics/coinRuns';
import { binomialPMF } from '@/utils/distributions';
import { readings, histogram, alignBins, intervalStats } from '@/lib/statistics/measurementHistogram';
import { intervalLabel, meanTest } from '@/lib/statistics/knownVariance';
import { CORRELATION_EXAMPLE_DATA as fuel } from '@/lib/statistics/correlationExample';
import { optimalRegression as fit, predict, squaredError } from '@/lib/statistics/leastSquaresExample';

const compiled = new WebAssembly.Module(readFileSync('public/lab-motion.wasm'));
const api = new WebAssembly.Instance(compiled).exports;
api.__wasm_call_ctors?.();

describe('one binomial count per run', () => {
  it('recovers the model from all 32 equally likely sequences of five fair flips', () => {
    let flip = 0;
    const batch = simulateRuns(5, 0.5, 32, () => {
      const i = flip++;
      return (Math.floor(i / 5) >> (i % 5)) & 1 ? 0.25 : 0.75;
    });
    expect(flip).toBe(160);
    expect(batch.counts).toEqual([1, 5, 10, 10, 5, 1]);
    batch.counts.forEach((count, k) => expect(count / batch.total).toBe(binomialPMF(k, 5, 0.5)));
    expect(observedMoments(batch)).toEqual({ mean: 2.5, variance: 1.25 });
    expect(batch.last).toEqual([true, true, true, true, true]);
    expect(batch.recent).toHaveLength(10);
  });

  it('keeps full counts across batches and bounds the history at both probability extremes', () => {
    for (const p of [0, 1]) {
      const old = emptyRuns(50);
      expect(observedMoments(old)).toBeNull();
      const initial = combineRuns(old, simulateRuns(50, p, 100));
      const all = combineRuns(initial, simulateRuns(50, p, 10000));
      expect(initial.total).toBe(100);
      expect(all.total).toBe(10100);
      expect(all.counts[50 * p]).toBe(10100);
      expect(all.recent).toEqual(Array(10).fill(50 * p));
      expect(observedMoments(all)).toEqual({ mean: 50 * p, variance: 0 });
    }
  });

  it('finishes revealing each coin before moving one count to its final location', () => {
    for (const n of [1, 10, 50]) {
      for (let i = 0; i < n; i++) {
        expect(api.reveal(0, i, n)).toBe(0);
        expect(api.reveal(0.58, i, n)).toBeCloseTo(1, 12);
      }
    }
    for (const axis of [0, 1]) {
      expect(api.collect(0.58, 25, 125, axis)).toBe(25);
      expect(api.collect(1, 25, 125, axis)).toBeCloseTo(125, 12);
    }
    expect(api.collect(0.8, 0, 1, 0)).toBeGreaterThan(api.collect(0.8, 0, 1, 1));
  });
});

describe('bin width and interval area', () => {
  it('includes exact edges, counts individual readings and keeps the model separate', () => {
    const bins = histogram(10, [-2, -1.6, -0.4, 0, 0.4, 2]);
    expect(bins.map(b => b.count)).toEqual([1, 1, 0, 0, 1, 1, 1, 0, 0, 1]);
    expect(Math.max(...readings.map(Math.abs))).toBeLessThan(2);
    const interval = intervalStats(-0.4, 0.4);
    expect(interval.count).toBe(585);
    expect(interval.probability).toBeCloseTo(0.57628920283, 9);
    expect(intervalStats(0, 0.0001).count).toBe(0);
    expect(intervalStats(0, 0.0001).probability).toBeGreaterThan(0);
    expect(intervalStats(-2, 2).count).toBe(1000);
  });

  it('keeps a unit area at every bin count and in all 2,116 pairwise transitions', () => {
    const groups = Array.from({ length: 46 }, (_, i) => histogram(i + 5));
    for (const [index, bins] of groups.entries()) {
      expect(bins).toHaveLength(index + 5);
      expect(bins.reduce((sum, b) => sum + b.count, 0)).toBe(1000);
      expect(Math.max(...bins.map(b => b.height))).toBeLessThanOrEqual(1);
      for (const next of groups) {
        const parts = alignBins(bins, next);
        const area = parts.reduce((a, b) => a + (b.right - b.left) * api.glide(0.37, b.from, b.to), 0);
        expect(area).toBeCloseTo(1, 12);
      }
    }
  });
});

describe('inverting the z-test', () => {
  const sampleData = [42.5,39.8,40.3,43.1,39.6,41,39.9,42.1,40.7,41.6,42.1,40.8];
  const test = (hypothesisType, alpha = 0.001, values = sampleData) =>
    meanTest({ sampleData: values, mu0: 40, sigma: 1.2, alpha, hypothesisType });

  it('distinguishes the same observation under different preselected alternatives', () => {
    const right = test('right'), left = test('left'), both = test('two');
    expect(right.zStat).toBeCloseTo(3.247595264192, 10);
    expect(right.pValue).toBeCloseTo(0.000581923479, 10);
    expect(right.pValue + left.pValue).toBeCloseTo(1, 12);
    expect(both.pValue).toBeCloseTo(2 * right.pValue, 12);
    expect([right.rejectH0, left.rejectH0, both.rejectH0]).toEqual([true, false, false]);
    expect(intervalLabel(right.confidenceInterval)).toBe('[40.055, ∞)');
    expect(intervalLabel(left.confidenceInterval)).toBe('(−∞, 42.195]');
    expect(intervalLabel(both.confidenceInterval)).toBe('[39.985, 42.265]');
  });

  it('agrees across p-values, critical regions and confidence sets for both signs of z', () => {
    for (const values of [sampleData, sampleData.map(x => 80 - x), [40, 40, 40]]) {
      for (const side of ['left', 'right', 'two']) {
        const initial = test(side, 0.05, values);
        for (const alpha of [0.001, 0.01, 0.05, 0.1]) {
          const { zStat, criticalValue, pValue, confidenceInterval, rejectH0 } = test(side, alpha, values);
          expect(pValue).toBe(initial.pValue);
          const directed = side === 'two' ? Math.abs(zStat) : (side === 'right' ? zStat : -zStat);
          expect(rejectH0).toBe(directed > criticalValue);
          expect(rejectH0).toBe(!confidenceInterval.contains);
        }
      }
    }
  });
});

it('keeps every intermediate regression line through the mean point and minimizes actual squared gaps', () => {
  expect(fit.b1).toBeCloseTo(14.9475, 4);
  expect(fit.b0).toBeCloseTo(74.2833, 4);
  expect(fit.sse).toBeCloseTo(21.2498168752, 8);
  for (const slope of [0, 10, fit.b1, 20, 22]) {
    for (const t of [0, 0.2, 0.5, 0.85, 1]) {
      const value = api.glide(t, 10, slope);
      const errors = fuel.map(({ x, y }) => {
        const estimate = api.pivot(t, 10, slope, x - fit.xMean, fit.yMean);
        expect(estimate).toBeCloseTo(predict(value, x), 10);
        return y - estimate;
      });
      expect(errors.reduce((sum, e) => sum + e, 0)).toBeCloseTo(0, 10);
      const sse = errors.reduce((sum, e) => sum + e ** 2, 0);
      expect(sse).toBeCloseTo(squaredError(value), 10);
      expect(sse).toBeGreaterThanOrEqual(fit.sse - 1e-9);
    }
  }
});
