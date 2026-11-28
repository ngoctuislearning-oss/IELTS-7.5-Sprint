import React from 'react';
import { ListeningMapLandmark, ListeningMapSpec } from '../types';

function landmarkStyle(category: ListeningMapLandmark['category']): {
  fill: string;
  stroke: string;
  text: string;
} {
  switch (category) {
    case 'green':
      return { fill: '#dcfce7', stroke: '#15803d', text: '#14532d' };
    case 'water':
      return { fill: '#dbeafe', stroke: '#1d4ed8', text: '#1e3a8a' };
    case 'road':
      return { fill: '#e2e8f0', stroke: '#94a3b8', text: '#334155' };
    case 'entrance':
      return { fill: '#fef3c7', stroke: '#b45309', text: '#78350f' };
    case 'building':
    default:
      return { fill: '#f1f5f9', stroke: '#475569', text: '#0f172a' };
  }
}

interface ListeningMapVisualProps {
  mapSpec: ListeningMapSpec;
  selectedPinLetters?: string[];
}

export const ListeningMapVisual: React.FC<ListeningMapVisualProps> = ({
  mapSpec,
  selectedPinLetters = [],
}) => {
  const vw = 540;
  const vh = 310;
  const selectedSet = new Set(selectedPinLetters.map((s) => s.trim().toUpperCase()));

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-slate-900">{mapSpec.title}</div>
          {mapSpec.subtitle && <div className="text-[11px] text-slate-500">{mapSpec.subtitle}</div>}
        </div>
        {mapSpec.compassNorth !== false && (
          <span className="font-mono-tabular text-[11px] font-semibold text-slate-600">
            Compass: N ↑ · E → · S ↓ · W ←
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${vw} ${vh}`}
        className="w-full rounded-lg border border-slate-200 bg-slate-50/70"
        role="img"
        aria-label={mapSpec.title}
      >
        {/* Gridlines */}
        <line x1={vw / 2} y1={0} x2={vw / 2} y2={vh} stroke="#e2e8f0" strokeDasharray="4 4" strokeWidth={1} />
        <line x1={0} y1={vh / 2} x2={vw} y2={vh / 2} stroke="#e2e8f0" strokeDasharray="4 4" strokeWidth={1} />

        {/* Landmarks */}
        {mapSpec.landmarks.map((lm, idx) => {
          const st = landmarkStyle(lm.category);
          const x = (Math.max(1, Math.min(92, lm.x)) / 100) * vw;
          const y = (Math.max(1, Math.min(92, lm.y)) / 100) * vh;
          const w = (Math.max(8, Math.min(96, lm.w)) / 100) * vw;
          const h = (Math.max(7, Math.min(80, lm.h)) / 100) * vh;
          return (
            <g key={`${lm.label}-${idx}`}>
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                rx={4}
                fill={st.fill}
                stroke={st.stroke}
                strokeWidth={1.3}
              />
              <text
                x={x + w / 2}
                y={y + h / 2 + 3}
                textAnchor="middle"
                fill={st.text}
                className="text-[10px] font-semibold"
              >
                {lm.label}
              </text>
            </g>
          );
        })}

        {/* Lettered Pins (A–H) */}
        {mapSpec.pins.map((pin) => {
          const cx = (Math.max(5, Math.min(95, pin.x)) / 100) * vw;
          const cy = (Math.max(8, Math.min(92, pin.y)) / 100) * vh;
          const isUsed = selectedSet.has(pin.letter.toUpperCase());

          return (
            <g key={pin.letter}>
              <circle
                cx={cx}
                cy={cy}
                r={14}
                fill={isUsed ? '#1d4ed8' : '#ffffff'}
                stroke={isUsed ? '#1e3a8a' : '#1d4ed8'}
                strokeWidth={2}
              />
              <text
                x={cx}
                y={cy + 4}
                textAnchor="middle"
                fill={isUsed ? '#ffffff' : '#1d4ed8'}
                className="font-mono text-[12px] font-bold"
              >
                {pin.letter}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
