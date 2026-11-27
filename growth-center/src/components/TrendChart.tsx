'use client';

import React, { useState } from 'react';

interface DailyPoint {
  date: string;
  spend_inr: number;
  sessions: number;
  registrations: number;
  checkins: number;
}

type MetricKey = 'registrations' | 'checkins' | 'spend_inr';

const METRICS: Array<{ key: MetricKey; label: string; color: string }> = [
  { key: 'registrations', label: 'Registrations', color: '#2563EB' },
  { key: 'checkins', label: 'Gate Check-ins', color: '#10B981' },
  { key: 'spend_inr', label: 'Daily Spend', color: '#171717' },
];

export function TrendChart({ data }: { data: DailyPoint[] }) {
  const [metric, setMetric] = useState<MetricKey>('registrations');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-[#EAEAEA] bg-[#F7F7F5] text-xs text-[#737373]">
        No daily activity recorded up to this snapshot date.
      </div>
    );
  }

  const activeMetric = METRICS.find((m) => m.key === metric) ?? METRICS[0];
  const values = data.map((d) => d[metric]);
  const maxVal = Math.max(1, ...values);

  const width = 680;
  const height = 210;
  const padL = 44;
  const padR = 14;
  const padT = 18;
  const padB = 28;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const stepX = data.length > 1 ? chartW / (data.length - 1) : chartW;

  const coords = data.map((d, i) => ({
    x: padL + i * stepX,
    y: padT + chartH - (d[metric] / maxVal) * chartH,
    point: d,
  }));

  const linePoints = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `M ${coords[0].x.toFixed(1)},${(padT + chartH).toFixed(1)} ` +
      coords.map((p) => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') +
      ` L ${coords[coords.length - 1].x.toFixed(1)},${(padT + chartH).toFixed(1)} Z`
      : '';

  const hovered = hoverIdx !== null ? coords[hoverIdx] : null;
  const firstDate = data[0]?.date ?? '';
  const midDate = data[Math.floor(data.length / 2)]?.date ?? '';
  const lastDate = data[data.length - 1]?.date ?? '';

  function formatYLabel(val: number): string {
    if (metric === 'spend_inr') {
      return val >= 1000 ? `₹${(val / 1000).toFixed(0)}k` : `₹${Math.round(val)}`;
    }
    return Math.round(val).toLocaleString('en-IN');
  }

  function formatPointVal(pt: DailyPoint): string {
    const val = pt[metric];
    if (metric === 'spend_inr') return `₹${val.toLocaleString('en-IN')}`;
    if (metric === 'checkins') return `${val.toLocaleString('en-IN')} check-ins`;
    return `${val.toLocaleString('en-IN')} registrations`;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-[#EAEAEA] bg-[#F7F7F5] p-0.5 text-xs">
          {METRICS.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setMetric(m.key)}
              className={`rounded-md px-2.5 py-1 font-medium transition ${metric === m.key
                  ? 'bg-white text-[#171717] shadow-xs'
                  : 'text-[#737373] hover:text-[#171717]'
                }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-[#737373] tabular-nums">
          {hovered ? (
            <span className="font-medium text-[#171717]">
              {hovered.point.date}: <span className="text-[#2563EB]">{formatPointVal(hovered.point)}</span>
            </span>
          ) : (
            <span>Peak daily: {formatYLabel(maxVal)}</span>
          )}
        </div>
      </div>

      {/* Responsive SVG with zero horizontal overflow */}
      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-52 w-full"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id={`grad-${metric}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={activeMetric.color} stopOpacity="0.16" />
              <stop offset="100%" stopColor={activeMetric.color} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {[0, 0.33, 0.66, 1].map((frac) => {
            const y = padT + chartH - frac * chartH;
            return (
              <g key={frac}>
                <line x1={padL} x2={width - padR} y1={y} y2={y} stroke="#F0F0ED" />
                <text
                  x={padL - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-[#A3A3A3] text-[10px] tabular-nums"
                >
                  {formatYLabel(frac * maxVal)}
                </text>
              </g>
            );
          })}

          {metric === 'checkins' ? (
            coords.map((c, idx) => {
              const barH = (c.point.checkins / maxVal) * chartH;
              if (barH <= 0) return null;
              return (
                <rect
                  key={c.point.date}
                  x={c.x - 4}
                  y={padT + chartH - barH}
                  width={Math.max(4, Math.min(12, stepX * 0.6))}
                  height={barH}
                  rx={3}
                  fill={hoverIdx === idx ? '#059669' : '#10B981'}
                />
              );
            })
          ) : (
            <>
              {areaPath && <path d={areaPath} fill={`url(#grad-${metric})`} />}
              <polyline
                fill="none"
                stroke={activeMetric.color}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={linePoints}
              />
            </>
          )}

          {/* Hover vertical guide & active dot */}
          {hovered && (
            <g>
              <line
                x1={hovered.x}
                x2={hovered.x}
                y1={padT}
                y2={padT + chartH}
                stroke="#D4D4D4"
                strokeDasharray="3 3"
              />
              <circle
                cx={hovered.x}
                cy={hovered.y}
                r={4}
                fill={activeMetric.color}
                stroke="#FFFFFF"
                strokeWidth={2}
              />
            </g>
          )}

          {/* Invisible hit zones for smooth scrubbing */}
          {coords.map((c, idx) => (
            <rect
              key={`hit-${c.point.date}`}
              x={c.x - stepX / 2}
              y={padT}
              width={Math.max(8, stepX)}
              height={chartH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(idx)}
            />
          ))}

          <text x={padL} y={height - 6} textAnchor="start" className="fill-[#A3A3A3] text-[10px]">
            {firstDate}
          </text>
          <text
            x={padL + chartW / 2}
            y={height - 6}
            textAnchor="middle"
            className="fill-[#A3A3A3] text-[10px]"
          >
            {midDate}
          </text>
          <text x={width - padR} y={height - 6} textAnchor="end" className="fill-[#A3A3A3] text-[10px]">
            {lastDate}
          </text>
        </svg>
      </div>
    </div>
  );
}
