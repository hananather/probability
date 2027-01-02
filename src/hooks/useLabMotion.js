'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { usePageVisibility, useReducedMotion } from '@/hooks/useReducedMotion';

let motion;
let pending;

// The server and DOM always have an exact resting state. Motion is optional:
// a slow fetch, blocked Wasm or changing OS preference cannot hold up an action.
function loadMotion() {
  if (!pending && typeof WebAssembly !== 'undefined' && typeof fetch === 'function') {
    pending = fetch('/lab-motion.wasm', { priority: 'low' })
      .then(async response => {
        if (!response.ok) return;
        const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), {});
        const api = instance.exports;
        api.__wasm_call_ctors?.();
        if (api.tile(1, 1, 0, 0) === 25 && api.glide(0.5, 0, 2) === 1 &&
          api.turn(1, 0, 90, 0) === 90 && api.flight(0.32) > 0 &&
          api.pivot(0.5, 0, 2, 1, 2) === 3 && api.reveal(1, 9, 10) === 1 &&
          api.collect(0, 5, 10, 1) === 5) motion = api;
      }).catch(() => {});
  }
}

export function useLabMotion() {
  const reduced = useReducedMotion();
  const visible = usePageVisibility();
  const enabled = visible && !reduced;
  useEffect(() => { if (enabled) loadMotion(); }, [enabled]);
  return enabled;
}

// 'draw' is stable until the target changes. It receives null for the exact
// end state, even if motion was interrupted while the tab was hidden.
export function useMovement(enabled, duration, draw) {
  const previous = useRef(draw);
  useLayoutEffect(() => {
    const changed = previous.current !== draw;
    previous.current = draw;
    if (!changed || !enabled || !motion) {
      draw(1, null);
      return;
    }
    const start = performance.now();
    let request;
    function step(now, initial = false) {
      if (!initial && now <= start) {
        request = requestAnimationFrame(step);
        return;
      }
      const phase = (now - start) / duration;
      if (phase >= 1 || !motion) {
        draw(1, null);
        return;
      }
      try {
        draw(phase, motion);
      } catch (error) {
        if (!(error instanceof WebAssembly.RuntimeError)) throw error;
        motion = undefined;
        draw(1, null);
        return;
      }
      request = requestAnimationFrame(step);
    }
    step(start, true);
    return () => cancelAnimationFrame(request);
  }, [draw, duration, enabled]);
}
