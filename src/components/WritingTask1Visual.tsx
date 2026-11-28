import React from 'react';
import {
  BarChartVisual,
  LineChartVisual,
  MapComparisonVisual,
  MapFeature,
  MixedChartVisual,
  PieChartsVisual,
  ProcessDiagramVisual,
  SingleVisualPanel,
  TableVisual,
  WritingTask1VisualSpec,
} from '../types';

const PALETTE = [
  '#1d4ed8', // Royal Blue
  '#0f766e', // Deep Teal
  '#d97706', // Warm Amber
  '#be123c', // Crimson
  '#4f46e5', // Indigo
  '#475569', // Slate
];

function formatNum(val: number, unit?: string): string {
  const rounded = Number.isInteger(val) ? String(val) : val.toFixed(1).replace(/\.0$/, '');
  if (!unit) return rounded;
  if (unit === '%') return `${rounded}%`;
  return rounded;
}

function niceAxisScale(maxRaw: number): { maxVal: number; ticks: number[] } {
  const safeMax = Math.max(1, maxRaw);
  const roughStep = safeMax / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;
  let stepMultiplier = 1;
  if (normalized > 5) stepMultiplier = 10;
  else if (normalized > 2) stepMultiplier = 5;
  else if (normalized > 1) stepMultiplier = 2;
  const step = stepMultiplier * magnitude;
  const maxVal = Math.ceil(safeMax / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= maxVal + step * 0.01; v += step) {
    ticks.push(Math.round(v * 100) / 100);
  }
  return { maxVal, ticks };
}

const LineGraphSVG: React.FC<{ spec: LineChartVisual }> = ({ spec }) => {
  const allVals = spec.series.flatMap((s) => s.values);
  const maxRaw = Math.max(...allVals, 10);
  const { maxVal, ticks } = niceAxisScale(maxRaw);

  const width = 560;
  const height = 270;
  const padLeft = 52;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 40;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const xCount = Math.max(2, spec.xLabels.length);

  const getX = (idx: number) =>
    padLeft + (xCount === 1 ? plotW / 2 : (idx / (xCount - 1)) * plotW);
  const getY = (val: number) => padTop + plotH - (val / maxVal) * plotH;

  return (
    <div className="space-y-2.5">
      <div>
        <div className="text-xs font-semibold text-slate-900">{spec.title}</div>
        {spec.subtitle && <div className="text-[11px] text-slate-500">{spec.subtitle}</div>}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible rounded-lg border border-slate-200 bg-white"
        role="img"
        aria-label={spec.title}
      >
        {/* Y-Axis Label */}
        <text
          x={14}
          y={padTop + plotH / 2}
          transform={`rotate(-90 14 ${padTop + plotH / 2})`}
          textAnchor="middle"
          className="fill-slate-500 text-[10px] font-medium"
        >
          {spec.yAxisLabel}
        </text>

        {/* Horizontal Gridlines & Y Ticks */}
        {ticks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={tick === 0 ? '#94a3b8' : '#e2e8f0'}
                strokeDasharray={tick === 0 ? undefined : '3 3'}
                strokeWidth={1}
              />
              <text
                x={padLeft - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-500 font-mono text-[10px]"
              >
                {formatNum(tick, spec.unit)}
              </text>
            </g>
          );
        })}

        {/* X Axis Labels */}
        {spec.xLabels.map((label, idx) => (
          <text
            key={`${label}-${idx}`}
            x={getX(idx)}
            y={height - 16}
            textAnchor="middle"
            className="fill-slate-600 font-mono text-[10px] font-medium"
          >
            {label}
          </text>
        ))}

        {/* Lines & Markers */}
        {spec.series.map((series, sIdx) => {
          const color = series.color || PALETTE[sIdx % PALETTE.length];
          const points = series.values
            .slice(0, spec.xLabels.length)
            .map((val, idx) => `${getX(idx)},${getY(val)}`)
            .join(' ');
          return (
            <g key={series.name}>
              <polyline
                fill="none"
                stroke={color}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                points={points}
              />
              {series.values.slice(0, spec.xLabels.length).map((val, idx) => {
                const cx = getX(idx);
                const cy = getY(val);
                return (
                  <g key={idx}>
                    <circle cx={cx} cy={cy} r={4} fill="#ffffff" stroke={color} strokeWidth={2} />
                    <text
                      x={cx}
                      y={cy - 8}
                      textAnchor="middle"
                      className="font-mono text-[9px] font-semibold"
                      fill={color}
                    >
                      {formatNum(val, spec.unit)}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-[11px] text-slate-700">
        {spec.series.map((s, idx) => {
          const color = s.color || PALETTE[idx % PALETTE.length];
          return (
            <span key={s.name} className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-4 rounded-xs" style={{ backgroundColor: color }} />
              <span className="font-medium">{s.name}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
};

const BarChartSVG: React.FC<{ spec: BarChartVisual }> = ({ spec }) => {
  const catCount = Math.max(1, spec.categories.length);
  const seriesCount = Math.max(1, spec.series.length);

  let maxRaw = 10;
  if (spec.variant === 'stacked') {
    const totals = spec.categories.map((_, cIdx) =>
      spec.series.reduce((acc, s) => acc + (Number(s.values[cIdx]) || 0), 0)
    );
    maxRaw = Math.max(...totals, 10);
  } else {
    maxRaw = Math.max(...spec.series.flatMap((s) => s.values), 10);
  }
  const { maxVal, ticks } = niceAxisScale(maxRaw);

  const width = 560;
  const height = 275;
  const padLeft = 52;
  const padRight = 20;
  const padTop = 24;
  const padBottom = 46;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const groupW = plotW / catCount;

  const getY = (val: number) => padTop + plotH - (val / maxVal) * plotH;

  return (
    <div className="space-y-2.5">
      <div>
        <div className="text-xs font-semibold text-slate-900">{spec.title}</div>
        {spec.subtitle && <div className="text-[11px] text-slate-500">{spec.subtitle}</div>}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible rounded-lg border border-slate-200 bg-white"
        role="img"
        aria-label={spec.title}
      >
        <text
          x={14}
          y={padTop + plotH / 2}
          transform={`rotate(-90 14 ${padTop + plotH / 2})`}
          textAnchor="middle"
          className="fill-slate-500 text-[10px] font-medium"
        >
          {spec.yAxisLabel}
        </text>

        {ticks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={tick === 0 ? '#94a3b8' : '#e2e8f0'}
                strokeDasharray={tick === 0 ? undefined : '3 3'}
                strokeWidth={1}
              />
              <text
                x={padLeft - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-500 font-mono text-[10px]"
              >
                {formatNum(tick, spec.unit)}
              </text>
            </g>
          );
        })}

        {spec.categories.map((cat, cIdx) => {
          const groupStartX = padLeft + cIdx * groupW;
          const groupCenter = groupStartX + groupW / 2;
          const labelLines = cat.length > 16 ? cat.split(/\s+(?=\S+$)/) : [cat];

          if (spec.variant === 'stacked') {
            const barW = Math.min(44, groupW * 0.52);
            const barX = groupCenter - barW / 2;
            let runningSum = 0;

            return (
              <g key={cat}>
                {spec.series.map((s, sIdx) => {
                  const val = Number(s.values[cIdx]) || 0;
                  const yBottom = getY(runningSum);
                  runningSum += val;
                  const yTop = getY(runningSum);
                  const rectH = Math.max(0, yBottom - yTop);
                  const color = s.color || PALETTE[sIdx % PALETTE.length];
                  return (
                    <g key={s.name}>
                      <rect x={barX} y={yTop} width={barW} height={rectH} fill={color} rx={1.5} />
                      {rectH >= 13 && (
                        <text
                          x={groupCenter}
                          y={yTop + rectH / 2 + 3}
                          textAnchor="middle"
                          className="fill-white font-mono text-[9px] font-semibold"
                        >
                          {formatNum(val, spec.unit)}
                        </text>
                      )}
                    </g>
                  );
                })}
                {labelLines.map((line, lIdx) => (
                  <text
                    key={lIdx}
                    x={groupCenter}
                    y={height - 26 + lIdx * 11}
                    textAnchor="middle"
                    className="fill-slate-700 text-[10px] font-medium"
                  >
                    {line}
                  </text>
                ))}
              </g>
            );
          }

          // Grouped bars
          const usableGroupW = groupW * 0.72;
          const barGap = 4;
          const barW = Math.max(10, Math.min(28, (usableGroupW - barGap * (seriesCount - 1)) / seriesCount));
          const totalBarsW = barW * seriesCount + barGap * (seriesCount - 1);
          const startBarX = groupCenter - totalBarsW / 2;

          return (
            <g key={cat}>
              {spec.series.map((s, sIdx) => {
                const val = Number(s.values[cIdx]) || 0;
                const barX = startBarX + sIdx * (barW + barGap);
                const yTop = getY(val);
                const barH = Math.max(0, padTop + plotH - yTop);
                const color = s.color || PALETTE[sIdx % PALETTE.length];
                return (
                  <g key={s.name}>
                    <rect x={barX} y={yTop} width={barW} height={barH} fill={color} rx={2} />
                    <text
                      x={barX + barW / 2}
                      y={yTop - 4}
                      textAnchor="middle"
                      className="fill-slate-700 font-mono text-[8.5px] font-semibold"
                    >
                      {formatNum(val, spec.unit)}
                    </text>
                  </g>
                );
              })}
              {labelLines.map((line, lIdx) => (
                <text
                  key={lIdx}
                  x={groupCenter}
                  y={height - 26 + lIdx * 11}
                  textAnchor="middle"
                  className="fill-slate-700 text-[10px] font-medium"
                >
                  {line}
                </text>
              ))}
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-[11px] text-slate-700">
        {spec.series.map((s, idx) => {
          const color = s.color || PALETTE[idx % PALETTE.length];
          return (
            <span key={s.name} className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: color }} />
              <span className="font-medium">{s.name}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
};

const PieChartsSVG: React.FC<{ spec: PieChartsVisual }> = ({ spec }) => {
  const allLabels = Array.from(
    new Set(spec.charts.flatMap((c) => c.slices.map((s) => s.label)))
  );
  const colorMap = new Map<string, string>();
  allLabels.forEach((lbl, idx) => colorMap.set(lbl, PALETTE[idx % PALETTE.length]));

  const polarToCartesian = (cx: number, cy: number, r: number, angleDeg: number) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  };

  const describeArc = (cx: number, cy: number, r: number, startAngle: number, endAngle: number) => {
    const sweep = endAngle - startAngle;
    if (sweep >= 359.9) {
      return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`;
    }
    const start = polarToCartesian(cx, cy, r, endAngle);
    const end = polarToCartesian(cx, cy, r, startAngle);
    const largeArc = sweep <= 180 ? '0' : '1';
    return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
  };

  return (
    <div className="space-y-3">
      <div>
        <div className="text-xs font-semibold text-slate-900">{spec.title}</div>
        {spec.subtitle && <div className="text-[11px] text-slate-500">{spec.subtitle}</div>}
      </div>

      <div
        className={`grid gap-4 ${
          spec.charts.length >= 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {spec.charts.map((panel) => {
          const total = Math.max(
            1,
            panel.slices.reduce((sum, s) => sum + Math.max(0, Number(s.value) || 0), 0)
          );
          let currentAngle = 0;

          return (
            <div
              key={panel.panelTitle}
              className="flex flex-col items-center rounded-lg border border-slate-200 bg-white p-3.5"
            >
              <div className="mb-2 text-xs font-semibold text-slate-800">{panel.panelTitle}</div>
              <svg viewBox="0 0 210 210" className="h-44 w-44" role="img" aria-label={panel.panelTitle}>
                {panel.slices.map((slice) => {
                  const val = Math.max(0, Number(slice.value) || 0);
                  const angle = (val / total) * 360;
                  const startA = currentAngle;
                  const endA = currentAngle + angle;
                  const midA = startA + angle / 2;
                  currentAngle = endA;

                  const color = slice.color || colorMap.get(slice.label) || PALETTE[0];
                  const labelPos = polarToCartesian(105, 105, 62, midA);
                  const pct = Math.round((val / total) * 100);

                  return (
                    <g key={slice.label}>
                      <path
                        d={describeArc(105, 105, 86, startA, endA)}
                        fill={color}
                        stroke="#ffffff"
                        strokeWidth={1.8}
                      />
                      {pct >= 6 && (
                        <text
                          x={labelPos.x}
                          y={labelPos.y + 3}
                          textAnchor="middle"
                          className="fill-white font-mono text-[10px] font-bold"
                        >
                          {formatNum(val, spec.unit || '%')}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-[11px] text-slate-700">
        {allLabels.map((lbl) => (
          <span key={lbl} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs"
              style={{ backgroundColor: colorMap.get(lbl) || PALETTE[0] }}
            />
            <span className="font-medium">{lbl}</span>
          </span>
        ))}
      </div>
    </div>
  );
};

const TableVisualView: React.FC<{ spec: TableVisual }> = ({ spec }) => {
  if (!spec.headers || spec.headers.length === 0) return null;
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      {spec.caption && (
        <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
          {spec.caption}
        </div>
      )}
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            {spec.headers.map((h, i) => (
              <th key={i} className="px-3 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {spec.rows.map((row, rIdx) => (
            <tr key={rIdx}>
              {row.map((cell, cIdx) => (
                <td key={cIdx} className="px-3 py-2 font-mono-tabular text-slate-800">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const ProcessDiagramSVG: React.FC<{ spec: ProcessDiagramVisual }> = ({ spec }) => {
  const steps = spec.steps.slice(0, 10);
  const cols = steps.length <= 4 ? 2 : 3;
  const rows = Math.ceil(steps.length / cols);

  const boxW = 162;
  const boxH = 74;
  const gapX = 28;
  const gapY = 34;
  const padX = 18;
  const padY = 20;

  const width = padX * 2 + cols * boxW + (cols - 1) * gapX;
  const height = padY * 2 + rows * boxH + (rows - 1) * gapY + (spec.isCyclical ? 28 : 0);

  // Serpentine layout so flow arrows connect cleanly row to row
  const positions = steps.map((_, idx) => {
    const row = Math.floor(idx / cols);
    const colInRow = idx % cols;
    const col = row % 2 === 1 ? cols - 1 - colInRow : colInRow;
    const x = padX + col * (boxW + gapX);
    const y = padY + row * (boxH + gapY);
    return { x, y, row, col };
  });

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-slate-900">{spec.title}</div>
          {spec.subtitle && <div className="text-[11px] text-slate-500">{spec.subtitle}</div>}
        </div>
        <span className="font-mono-tabular text-[11px] font-medium text-slate-500">
          {spec.isCyclical ? 'Cyclical Process' : 'Linear Sequence'} · {steps.length} Stages
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full rounded-lg border border-slate-200 bg-slate-50/50"
        role="img"
        aria-label={spec.title}
      >
        <defs>
          <marker id="proc-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,1 L7,4 L0,7 Z" fill="#1d4ed8" />
          </marker>
        </defs>

        {/* Arrows between sequential steps */}
        {steps.map((_, idx) => {
          if (idx >= steps.length - 1) return null;
          const a = positions[idx];
          const b = positions[idx + 1];
          let x1 = a.x + boxW;
          let y1 = a.y + boxH / 2;
          let x2 = b.x;
          let y2 = b.y + boxH / 2;

          if (a.row === b.row && b.col < a.col) {
            x1 = a.x;
            x2 = b.x + boxW;
          } else if (b.row > a.row) {
            x1 = a.x + boxW / 2;
            y1 = a.y + boxH;
            x2 = b.x + boxW / 2;
            y2 = b.y - 2;
          }

          return (
            <line
              key={`arr-${idx}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#1d4ed8"
              strokeWidth={1.8}
              markerEnd="url(#proc-arrow)"
            />
          );
        })}

        {/* Cyclical Return Arrow */}
        {spec.isCyclical && positions.length >= 2 && (
          <g>
            <path
              d={`M ${positions[positions.length - 1].x + boxW / 2} ${
                positions[positions.length - 1].y + boxH
              } L ${positions[positions.length - 1].x + boxW / 2} ${height - 14} L ${
                positions[0].x + 20
              } ${height - 14} L ${positions[0].x + 20} ${positions[0].y + boxH + 4}`}
              fill="none"
              stroke="#0f766e"
              strokeWidth={1.6}
              strokeDasharray="4 3"
              markerEnd="url(#proc-arrow)"
            />
            {spec.cycleReturnNote && (
              <text
                x={width / 2}
                y={height - 4}
                textAnchor="middle"
                className="fill-teal-800 text-[9px] font-semibold"
              >
                {spec.cycleReturnNote}
              </text>
            )}
          </g>
        )}

        {/* Step Nodes */}
        {steps.map((step, idx) => {
          const pos = positions[idx];
          const words = step.detail.split(/\s+/);
          const line1 = words.slice(0, 4).join(' ');
          const line2 = words.slice(4, 9).join(' ');
          return (
            <g key={step.id || idx}>
              <rect
                x={pos.x}
                y={pos.y}
                width={boxW}
                height={boxH}
                rx={6}
                fill="#ffffff"
                stroke="#cbd5e1"
                strokeWidth={1.2}
              />
              <rect x={pos.x} y={pos.y} width={boxW} height={20} rx={6} fill="#eff6ff" />
              <rect x={pos.x} y={pos.y + 14} width={boxW} height={6} fill="#eff6ff" />
              <text
                x={pos.x + 8}
                y={pos.y + 13}
                className="fill-blue-800 font-mono text-[9px] font-bold"
              >
                {String(step.stepNumber || idx + 1).padStart(2, '0')} · {step.label.slice(0, 20)}
              </text>
              <text x={pos.x + 8} y={pos.y + 37} className="fill-slate-700 text-[9.5px]">
                {line1}
              </text>
              {line2 && (
                <text x={pos.x + 8} y={pos.y + 50} className="fill-slate-700 text-[9.5px]">
                  {line2}
                </text>
              )}
              {step.stageTag && (
                <text x={pos.x + 8} y={pos.y + 65} className="fill-slate-400 text-[8.5px] font-medium">
                  {step.stageTag.slice(0, 26)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

function mapCategoryStyle(category: MapFeature['category']): {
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
      return { fill: '#e2e8f0', stroke: '#64748b', text: '#334155' };
    case 'transport':
      return { fill: '#fef3c7', stroke: '#b45309', text: '#78350f' };
    case 'residential':
      return { fill: '#ffe4e6', stroke: '#be123c', text: '#881337' };
    case 'facility':
      return { fill: '#e0e7ff', stroke: '#4338ca', text: '#312e81' };
    case 'building':
    default:
      return { fill: '#f1f5f9', stroke: '#475569', text: '#0f172a' };
  }
}

const MapComparisonSVG: React.FC<{ spec: MapComparisonVisual }> = ({ spec }) => {
  const panels = [spec.before, spec.after];
  const vw = 280;
  const vh = 220;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-slate-900">{spec.title}</div>
          {spec.subtitle && <div className="text-[11px] text-slate-500">{spec.subtitle}</div>}
        </div>
        <span className="font-mono-tabular text-[11px] font-medium text-slate-500">
          Compass: N ↑
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {panels.map((panel) => (
          <div key={panel.yearLabel} className="rounded-lg border border-slate-200 bg-white p-2.5">
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-800">
              <span>{panel.yearLabel}</span>
              <span className="font-mono text-[10px] font-medium text-slate-400">N ↑</span>
            </div>

            <svg
              viewBox={`0 0 ${vw} ${vh}`}
              className="w-full rounded border border-slate-200 bg-slate-50/70"
              role="img"
              aria-label={`${spec.title} - ${panel.yearLabel}`}
            >
              {/* Subtle grid */}
              <line x1={vw / 2} y1={0} x2={vw / 2} y2={vh} stroke="#e2e8f0" strokeDasharray="3 3" strokeWidth={0.8} />
              <line x1={0} y1={vh / 2} x2={vw} y2={vh / 2} stroke="#e2e8f0" strokeDasharray="3 3" strokeWidth={0.8} />

              {/* Optional Water Strip */}
              {spec.waterStrip && (
                <g>
                  {spec.waterStrip.position === 'top' && (
                    <rect x={0} y={0} width={vw} height={24} fill="#bfdbfe" />
                  )}
                  {spec.waterStrip.position === 'bottom' && (
                    <rect x={0} y={vh - 24} width={vw} height={24} fill="#bfdbfe" />
                  )}
                  {spec.waterStrip.position === 'left' && (
                    <rect x={0} y={0} width={28} height={vh} fill="#bfdbfe" />
                  )}
                  {spec.waterStrip.position === 'right' && (
                    <rect x={vw - 28} y={0} width={28} height={vh} fill="#bfdbfe" />
                  )}
                  <text
                    x={
                      spec.waterStrip.position === 'left'
                        ? 14
                        : spec.waterStrip.position === 'right'
                          ? vw - 14
                          : vw / 2
                    }
                    y={
                      spec.waterStrip.position === 'top'
                        ? 15
                        : spec.waterStrip.position === 'bottom'
                          ? vh - 9
                          : vh / 2
                    }
                    textAnchor="middle"
                    className="fill-blue-900 text-[9px] font-semibold"
                  >
                    {spec.waterStrip.label}
                  </text>
                </g>
              )}

              {/* Optional Main Road */}
              {spec.mainRoad && (
                <g>
                  {spec.mainRoad.orientation === 'horizontal' ? (
                    <>
                      <rect
                        x={0}
                        y={(spec.mainRoad.position / 100) * vh - 6}
                        width={vw}
                        height={12}
                        fill="#cbd5e1"
                      />
                      <line
                        x1={0}
                        y1={(spec.mainRoad.position / 100) * vh}
                        x2={vw}
                        y2={(spec.mainRoad.position / 100) * vh}
                        stroke="#ffffff"
                        strokeDasharray="6 4"
                        strokeWidth={1}
                      />
                      <text
                        x={vw / 2}
                        y={(spec.mainRoad.position / 100) * vh + 3}
                        textAnchor="middle"
                        className="fill-slate-700 text-[8px] font-semibold"
                      >
                        {spec.mainRoad.label}
                      </text>
                    </>
                  ) : (
                    <>
                      <rect
                        x={(spec.mainRoad.position / 100) * vw - 6}
                        y={0}
                        width={12}
                        height={vh}
                        fill="#cbd5e1"
                      />
                      <line
                        x1={(spec.mainRoad.position / 100) * vw}
                        y1={0}
                        x2={(spec.mainRoad.position / 100) * vw}
                        y2={vh}
                        stroke="#ffffff"
                        strokeDasharray="6 4"
                        strokeWidth={1}
                      />
                    </>
                  )}
                </g>
              )}

              {/* Features */}
              {panel.features.map((f) => {
                const st = mapCategoryStyle(f.category);
                const x = (Math.max(2, Math.min(90, f.x)) / 100) * vw;
                const y = (Math.max(2, Math.min(90, f.y)) / 100) * vh;
                const w = (Math.max(12, Math.min(50, f.w)) / 100) * vw;
                const h = (Math.max(12, Math.min(45, f.h)) / 100) * vh;
                const cx = x + w / 2;
                const cy = y + h / 2;
                const words = f.label.split(/\s+/);
                const line1 = words.slice(0, 2).join(' ');
                const line2 = words.slice(2, 4).join(' ');

                return (
                  <g key={f.id}>
                    {f.shape === 'circle' ? (
                      <ellipse
                        cx={cx}
                        cy={cy}
                        rx={w / 2}
                        ry={h / 2}
                        fill={st.fill}
                        stroke={st.stroke}
                        strokeWidth={1.3}
                      />
                    ) : (
                      <rect
                        x={x}
                        y={y}
                        width={w}
                        height={h}
                        rx={f.shape === 'pill' ? 10 : 4}
                        fill={st.fill}
                        stroke={st.stroke}
                        strokeWidth={1.3}
                      />
                    )}
                    <text
                      x={cx}
                      y={line2 ? cy - 2 : cy + 3}
                      textAnchor="middle"
                      fill={st.text}
                      className="text-[8.5px] font-semibold"
                    >
                      {line1}
                    </text>
                    {line2 && (
                      <text
                        x={cx}
                        y={cy + 8}
                        textAnchor="middle"
                        fill={st.text}
                        className="text-[8.5px] font-semibold"
                      >
                        {line2}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
            {panel.roadNotes && (
              <div className="mt-1.5 text-[10.5px] text-slate-500">{panel.roadNotes}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

const SinglePanelRenderer: React.FC<{ panel: SingleVisualPanel }> = ({ panel }) => {
  switch (panel.kind) {
    case 'line':
      return <LineGraphSVG spec={panel} />;
    case 'bar':
      return <BarChartSVG spec={panel} />;
    case 'pie':
      return <PieChartsSVG spec={panel} />;
    case 'table':
      return <TableVisualView spec={panel} />;
  }
};

const MixedChartView: React.FC<{ spec: MixedChartVisual }> = ({ spec }) => {
  return (
    <div className="space-y-4">
      <div>
        <div className="text-xs font-bold text-slate-900">{spec.title}</div>
        {spec.subtitle && <div className="text-[11px] text-slate-500">{spec.subtitle}</div>}
      </div>
      <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/40 p-3.5">
        <SinglePanelRenderer panel={spec.primary} />
        <div className="border-t border-slate-200 pt-3.5">
          <SinglePanelRenderer panel={spec.secondary} />
        </div>
      </div>
    </div>
  );
};

interface WritingTask1VisualProps {
  visualSpec?: WritingTask1VisualSpec;
  fallbackTable?: { caption: string; headers: string[]; rows: string[][] };
}

export const WritingTask1Visual: React.FC<WritingTask1VisualProps> = ({
  visualSpec,
  fallbackTable,
}) => {
  if (visualSpec) {
    switch (visualSpec.kind) {
      case 'line':
        return <LineGraphSVG spec={visualSpec} />;
      case 'bar':
        return <BarChartSVG spec={visualSpec} />;
      case 'pie':
        return <PieChartsSVG spec={visualSpec} />;
      case 'table':
        return <TableVisualView spec={visualSpec} />;
      case 'process':
        return <ProcessDiagramSVG spec={visualSpec} />;
      case 'map':
        return <MapComparisonSVG spec={visualSpec} />;
      case 'mixed':
        return <MixedChartView spec={visualSpec} />;
    }
  }

  if (fallbackTable && fallbackTable.headers && fallbackTable.headers.length > 0) {
    return (
      <TableVisualView
        spec={{
          kind: 'table',
          caption: fallbackTable.caption,
          headers: fallbackTable.headers,
          rows: fallbackTable.rows,
        }}
      />
    );
  }

  return null;
};
