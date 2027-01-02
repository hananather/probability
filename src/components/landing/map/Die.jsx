import { memo, useCallback, useRef } from 'react';
import { faces } from './models';
import { useMovement } from '@/hooks/useLabMotion';

// Index the marks on a 3 by 3 face. Opposite faces on the solid add to seven.
const dots = [[], [4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const rotations = [null, [0, 0], [0, 90], [90, 0], [-90, 0], [0, -90], [0, 180]];
const transform = (x, y, lift = 0) => `translateY(${-lift}px) rotateY(${y}deg) rotateX(${x}deg)`;
const rest = n => rotations[n].map(angle => -angle);

const Solid = memo(function Solid() {
  return faces.map(n => {
    const [x, y] = rotations[n];
    return (
      <span key={n} className="cm-face" style={{ transform: `rotateX(${x}deg) rotateY(${y}deg) translateZ(var(--half))` }}>
        {dots[n].map(i => <i key={i} style={{ gridRow: 1 + Math.floor(i / 3), gridColumn: 1 + i % 3 }} />)}
      </span>
    );
  });
});

export function Die({ value, roll, second = false, motion }) {
  const cube = useRef(null);
  const current = useRef(rest(value));
  const lastRoll = useRef(roll);
  const start = useRef(null);
  const draw = useCallback((t, api) => {
    if (t === 0) {
      start.current = { angles: current.current, tumble: lastRoll.current !== roll };
    }
    lastRoll.current = roll;
    const end = rest(value);
    let lift = 0;
    if (api) {
      const { angles, tumble } = start.current;
      const s = second ? -1 : 1;
      current.current = end.map((angle, axis) => {
        // Take the shortest path for a selection. Add a full turn for a roll.
        const from = angles[axis] - 360 * Math.round((angles[axis] - angle) / 360);
        return api.turn(t, from, angle, tumble ? (axis ? s : -1) : 0);
      });
      lift = api.flight(t) * (tumble ? 1 : 0.14);
    } else {
      current.current = end;
    }
    cube.current.style.transform = transform(...current.current, lift);
  }, [roll, second, value]);
  useMovement(motion, second ? 500 : 440, draw);
  return (
    <span aria-hidden="true" className={`cm-die${second ? ' cm-green' : ''}`}>
      <span className="cm-camera">
        <span ref={cube} className="cm-cube" data-face={value} style={{ transform: transform(...rest(value)) }}><Solid /></span>
      </span>
    </span>
  );
}
