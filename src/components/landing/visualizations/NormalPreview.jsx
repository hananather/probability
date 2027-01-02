import { useId } from 'react';
import { centralMass } from '../map/models';

const x = z => 160 + 37 * z;
const y = z => 138 - 115 * Math.exp(-0.5 * z * z);
const curve = Array.from({ length: 161 }, (_, i) => {
  const z = (i - 80) / 20;
  return `${i ? 'L' : 'M'}${x(z).toFixed(2)} ${y(z).toFixed(2)}`;
}).join(' ');

export default function NormalPreview({ tails = false }) {
  const id = 'normal' + useId().replace(/:/g, '');
  const cutoff = tails ? 1.96 : 1;
  const low = x(-cutoff), high = x(cutoff);
  const probability = tails ? (1 - centralMass(cutoff)) / 2 : centralMass(cutoff);
  const label = (100 * probability).toFixed(1) + '%';
  const color = tails ? '#ff91c2' : '#bd9bff';

  return (
    <svg viewBox="0 0 320 174">
      <defs>
        <linearGradient id={id + 'spectrum'}>
          <stop stopColor={tails ? '#ffc574' : '#80caff'} />
          <stop stopColor={color} offset=".56" />
          <stop stopColor={tails ? '#ff9195' : '#aa9aff'} offset="1" />
        </linearGradient>
        <pattern id={id + 'grain'} width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill={color} />
        </pattern>
        <clipPath id={id + 'bell'}><path d={curve + ' V138 H12 Z'} /></clipPath>
      </defs>
      <g clipPath={`url(#${id}bell)`}>
        <rect width="320" height="138" fill={color} opacity=".1" />
        <rect width="320" height="138" fill={`url(#${id}grain)`} opacity=".32" />
        {tails ? (
          <g fill={color}>
            <rect className="tail-left" x="12" width={low - 12} height="138" />
            <rect className="tail-right" x={high} width={308 - high} height="138" />
          </g>
        ) : (
          <g className="normal-area">
            <rect x={low} width={high - low} height="138" fill={`url(#${id}spectrum)`} opacity=".52" />
            <rect x={low} width={high - low} height="138" fill={`url(#${id}grain)`} />
          </g>
        )}
      </g>
      <path d={curve} fill="none" stroke={`url(#${id}spectrum)`} strokeWidth="2.2" />
      <path d={`M${low} ${y(cutoff)}V138 M${high} ${y(cutoff)}V138`} stroke="#ebe7ec" strokeWidth="1.4" />
      <path d="M160 23V138" stroke="#ebe7ec" strokeDasharray="3 4" />
      <path d="M12 139H308" stroke="#909793" />
      <text x={low} y="160">{tails ? '−1.96' : 'μ−σ'}</text>
      <text x={high} y="160">{tails ? '1.96' : 'μ+σ'}</text>
      <text x="160" y="160">{tails ? '0' : 'μ'}</text>
      <g className="fig-result">
        {tails ? [false, true].map(right => (
          <g key={String(right)}>
            <path d={right ? 'M259 58 Q279 86 247 130' : 'M61 58 Q41 86 73 130'}
              fill="none" stroke={color} strokeWidth="1.4" />
            <circle cx={right ? 247 : 73} cy="130" r="2.6" fill={color} />
            <text x={right ? 259 : 61} y="48">{label}</text>
          </g>
        )) : (
          <>
            <text x="66" y="37">{label}</text>
            <path d="M66 44 Q70 72 144 85" fill="none" stroke="#e4e8fc" strokeWidth="1.25" />
            <circle cx="144" cy="85" r="2.6" fill="#f7f6ec" />
          </>
        )}
      </g>
    </svg>
  );
}
