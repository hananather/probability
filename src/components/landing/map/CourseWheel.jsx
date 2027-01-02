import { chapterColors } from '../chapterColors';
import { topics, connections } from './topics';

const count = topics.length;
const round = n => Math.round(n * 100) / 100;
function polar(index, radius) {
  const angle = 2 * Math.PI * index / count;
  return [round(260 + Math.sin(angle) * radius), round(269 - Math.cos(angle) * radius)];
}

const points = topics.map((_, i) => polar(i, 196));
const arcs = points.map(([x, y], i) => {
  const [x2, y2] = points[(i + 1) % count];
  return `M${x} ${y} A196 196 0 0 1 ${x2} ${y2}`;
});
const spokes = points.map(([x, y], i) => {
  const [a, b] = polar(i - 0.33, 111);
  return `M260 269 Q${a} ${b} ${x} ${y}`;
});
const paths = connections.map(([a, b]) => {
  const [x, y] = points[a - 1];
  const [u, v] = points[b - 1];
  return Math.abs(a - b) === 1 ? arcs[a - 1] :
    `M${x} ${y} Q${round((x + u) * 0.4 + 52)} ${round((y + v) * 0.4 + 54)} ${u} ${v}`;
});

function WheelDrawing({ active }) {
  return (
    <svg className="wheel-drawing" viewBox="0 0 520 520" fill="none" aria-hidden="true">
      <circle cx="260" cy="269" r="152" stroke="#495451" strokeDasharray="1 6" />
      <circle cx="260" cy="269" r="88" stroke="#3c4543" />
      {arcs.map((d, i) => <path key={i} d={d} className="wheel-track" />)}
      {spokes.map((d, i) => (
        <path key={i} d={d} pathLength="1" stroke={chapterColors[i]} className="wheel-spoke"
          data-lit={active === i + 1 || undefined} />
      ))}
      {connections.map(([a, b], i) => {
        if (active !== a && active !== b) return null;
        return (
          <path key={i} d={paths[i]} pathLength="1" className="wheel-connection"
            stroke={chapterColors[active - 1]} data-backwards={active === b || undefined} />
        );
      })}
    </svg>
  );
}

function HubMark() {
  return (
    <svg className="wheel-mark" viewBox="-24 -24 48 48" fill="none" aria-hidden="true">
      {topics.map(({ short }, i) => (
        <g key={short} transform={`rotate(${i * 360 / count})`}>
          <path d="M0 -6 L0 -13" stroke={chapterColors[i]} strokeWidth="1.6" />
          <circle cy="-17" r="3.25" fill={chapterColors[i]} />
        </g>
      ))}
      <circle r="4" fill="currentColor" />
    </svg>
  );
}

export default function CourseWheel({ active, preview, cancel, select, focus }) {
  function controls(id) {
    return {
      type: 'button',
      'aria-pressed': active === id,
      'aria-controls': 'course-preview',
      'data-number': id,
      onPointerEnter: event => preview(id, event),
      onPointerMove: event => preview(id, event),
      onPointerLeave: cancel,
      onPointerCancel: cancel,
      onFocus: event => {
        if (event.currentTarget.matches(':focus-visible')) focus(id);
      },
      onClick: event => select(id, event.detail === 0),
    };
  }
  return (
    <div className="course-wheel" role="group" aria-label="Course map">
      <WheelDrawing active={active} />
      <button {...controls(0)} className="wheel-hub" aria-label="Course overview">
        <HubMark />Overview
      </button>
      {topics.map(({ short, title }, i) => {
        const id = i + 1;
        const [x, y] = points[i];
        const related = connections.some(pair => pair.includes(active) && pair.includes(id) && active !== id);
        return (
          <button key={short} {...controls(id)} aria-label={`Chapter ${id} · ${title}`}
            className="wheel-button" data-related={related || undefined}
            style={{ left: x / 5.2 + '%', top: y / 5.2 + '%', '--hue': chapterColors[i] }}>
            <span className="wheel-disc">
              <span className="wheel-index">{id}</span>
              <span>{short}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
