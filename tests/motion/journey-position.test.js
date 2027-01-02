import { describe, expect, it } from 'vitest';
import { journeyPosition } from '@/components/landing/components/journeyPosition';

function grid(columns) {
  return Array.from({ length: 7 }, (_, index) => ({
    index,
    top: 865 + Math.floor(index / columns) * 456,
    height: index === 6 ? 246 : 435,
  }));
}

describe('chapter shortcuts on a responsive grid', () => {
  it.each([1, 2, 3])('reaches all seven chapters in both directions with %i columns', columns => {
    const cards = grid(columns);
    const first = cards[0].top;
    const last = cards[6].top + cards[6].height;
    const stops = [];
    const values = [];
    for (let y = first; y <= last; y += 3) {
      const { section, progress } = journeyPosition(cards, y, 7);
      stops.push(section);
      values.push(progress);
    }
    expect([...new Set(stops)]).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(values.every((p, i) => !i || p >= values[i - 1])).toBe(true);
    expect(values[0]).toBe(0);
    expect(values.at(-1)).toBe(1);
    const reverse = new Set();
    for (let y = last; y >= first; y -= 3) reverse.add(journeyPosition(cards, y, 7).section);
    expect([...reverse]).toEqual([6, 5, 4, 3, 2, 1, 0]);
  });

  it('keeps the shortcuts out of the introduction and FAQ and tolerates fractional measurements', () => {
    const cards = grid(3);
    cards[1].top += 0.25;
    expect(journeyPosition([], 995, 7)).toBeNull();
    expect(journeyPosition(cards, 400, 7)).toBeNull();
    expect(journeyPosition(cards, 1080, 7).section).toBe(1);
    expect(journeyPosition(cards, 1316, 7).section).toBe(3);
    expect(journeyPosition(cards, 2030, 7)).toBeNull();
  });
});
