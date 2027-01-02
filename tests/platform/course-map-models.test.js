import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { centralMass, countPairs, pairs, position, readingModel, scoresModel, sums } from '@/components/landing/map/models';

describe('worked examples', () => {
  it('enumerates every pair once and includes the cutoff in the tail', () => {
    for (const grid of [true, false]) {
      expect(new Set(pairs.map(pair => String(position(pair, grid)))).size).toBe(36);
    }
    expect(sums.map(s => countPairs(s, false))).toEqual([1,2,3,4,5,6,5,4,3,2,1]);
    expect(sums.map(s => countPairs(s, true))).toEqual([36,35,33,30,26,21,15,10,6,3,1]);
  });
  it('uses a two-sided normal area and the sampling standard error', () => {
    expect(centralMass(0)).toBe(0);
    expect(readingModel(3, 4).chance).toBeCloseTo(0.682689492, 7);
    expect(readingModel(6, 2).chance).toBeCloseTo(0.045500264, 7);
    expect(readingModel(6, 3).chance).toBeCloseTo(0.002699796, 7);
    expect(readingModel(5, 1).chance).toBeCloseTo(0.19741265, 7);
    expect(readingModel(5, 16).spread).toBe(1);
    expect(readingModel(5, 61).chance).toBeLessThan(0.95);
    expect(readingModel(5, 62).chance).toBeGreaterThan(0.95);
    expect(readingModel(5, 64).chance).toBeCloseTo(0.954499736, 7);
  });
  it('fits the displayed points for every available score and sorts numerically', () => {
    for (let score = 0; score <= 100; score++) {
      const { points, slope, intercept, mean, median, r2 } = scoresModel(score);
      const squared = points.reduce((sum, { x, y }) => sum + (y - slope * x - intercept) ** 2, 0);
      const total = points.reduce((sum, { y }) => sum + (y - mean) ** 2, 0);
      expect(r2).toBeCloseTo(1 - squared / total, 10);
      expect(mean).toBe((250 + score) / 5);
      expect(median).toBe(Math.min(65, Math.max(60, score)));
      expect(slope).toBeCloseTo((2 * score - 95) / 10, 10);
    }
  });
});

it('checks every compiled Blood tile against its static endpoints', async () => {
  const bytes = readFileSync('public/lab-motion.wasm');
  const { module, instance } = await WebAssembly.instantiate(bytes, {});
  expect(WebAssembly.Module.imports(module)).toEqual([]);
  const api = instance.exports;
  api.__wasm_call_ctors?.();
  for (const pair of pairs) {
    for (const t of [0, 1]) {
      const xy = [0, 1].map(axis => api.tile(pair.a, pair.b, t, axis));
      expect(xy).toEqual(position(pair, !!t));
    }
    for (let i = 1; i < 20; i++) {
      const x = api.tile(pair.a, pair.b, i / 20, 0);
      const y = api.tile(pair.a, pair.b, i / 20, 1);
      expect(x >= 22 && x <= 528 && y >= 15 && y <= 271).toBe(true);
    }
  }
  expect(api.tile(1, 6, 0.5, 0)).toBeGreaterThan(275);
  expect(api.flight(0.32)).toBeGreaterThan(api.flight(0.77));
  for (const t of [0, 0.64, 0.90, 1]) expect(api.flight(t)).toBeCloseTo(0);
  expect(api.turn(1, -90, 180, -1)).toBe(-180);
  expect(api.glide(1, 4, 0.5)).toBe(0.5);
});
