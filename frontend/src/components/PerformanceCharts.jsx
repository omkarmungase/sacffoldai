import { useState } from 'react';

export const PARAMETER_LABELS = [
  { key: 'technicalAccuracy', label: 'Technical Accuracy' },
  { key: 'communicationSkills', label: 'Communication Skills' },
  { key: 'problemSolvingAbility', label: 'Problem-Solving Ability' },
  { key: 'relevanceOfAnswer', label: 'Relevance of Answer' },
  { key: 'clarityAndStructure', label: 'Clarity & Structure' },
];

export function ParameterScoreBars({ scores = {} }) {
  return (
    <div className="space-y-3.5">
      {PARAMETER_LABELS.map(({ key, label }) => {
        const value = Math.max(0, Math.min(100, Math.round(scores[key] || 0)));
        const barColor =
          value >= 80
            ? 'bg-emerald-500'
            : value >= 60
            ? 'bg-brand-500'
            : value >= 40
            ? 'bg-amber-500'
            : 'bg-rose-500';

        return (
          <div key={key}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="font-medium text-slate-700 dark:text-slate-300">{label}</span>
              <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                {value}/100
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full ${barColor} transition-all duration-500`}
                style={{ width: `${value}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function PerformanceTrendChart({ data = [] }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-center dark:border-slate-800">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
          Complete your first interview to unlock performance trend analytics.
        </p>
      </div>
    );
  }

  const width = 620;
  const height = 220;
  const padLeft = 36;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 32;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const points = data.map((item, idx) => {
    const x =
      data.length === 1
        ? padLeft + chartW / 2
        : padLeft + (idx / (data.length - 1)) * chartW;
    const y = padTop + chartH - ((item.score || 0) / 100) * chartH;
    return { x, y, ...item };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${
    padTop + chartH
  } L ${points[0].x.toFixed(1)} ${padTop + chartH} Z`;

  const activePoint = hoveredIndex !== null ? points[hoveredIndex] : null;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-56 w-full overflow-visible">
        <defs>
          <linearGradient id="trendAreaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padTop + chartH - (tick / 100) * chartH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="currentColor"
                strokeDasharray="4 4"
                className="text-slate-200 dark:text-slate-800"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {points.length > 1 ? <path d={areaPath} fill="url(#trendAreaGradient)" /> : null}
        {points.length > 1 ? (
          <path
            d={linePath}
            fill="none"
            stroke="#6366f1"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {points.map((pt, idx) => (
          <g key={pt.id || idx}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoveredIndex === idx ? 7 : 5}
              className="cursor-pointer fill-white stroke-brand-600 transition-all dark:fill-slate-900"
              strokeWidth="3"
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            />
            <text
              x={pt.x}
              y={height - 8}
              textAnchor="middle"
              className="fill-slate-500 text-[10px] font-mono dark:fill-slate-400"
            >
              {pt.label}
            </text>
          </g>
        ))}
      </svg>

      {activePoint ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-200 bg-brand-50/70 px-3.5 py-2 text-xs dark:border-brand-800/60 dark:bg-brand-950/40">
          <span className="font-semibold text-slate-900 dark:text-white">{activePoint.title}</span>
          <span className="font-mono font-semibold text-brand-700 dark:text-brand-300">
            Score: {activePoint.score}/100 ({activePoint.category})
          </span>
        </div>
      ) : null}
    </div>
  );
}
