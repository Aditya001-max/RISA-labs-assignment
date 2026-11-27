'use client';

import React from 'react';

interface ArcGaugeProps {
  value: number;
  goal: number;
  label: string;
  sublabel: string;
}

export function ArcGauge({ value, goal, label, sublabel }: ArcGaugeProps) {
  const safeGoal = Math.max(1, goal);
  const ratio = Math.min(1, Math.max(0, value / safeGoal));
  const pct = Math.round((value / safeGoal) * 100);

  // Semi-circle geometry from 180deg (left) to 0deg (right)
  const cx = 120;
  const cy = 112;
  const r = 84;
  const startX = cx - r;
  const startY = cy;
  const angle = Math.PI * (1 - ratio);
  const endX = cx + r * Math.cos(angle);
  const endY = cy - r * Math.sin(angle);
  const largeArc = 0;

  // Radial tick marks inside the arc (matches reference gauge aesthetic)
  const ticks = Array.from({ length: 29 }, (_, idx) => {
    const t = idx / 28;
    const a = Math.PI * (1 - t);
    const r1 = 64;
    const r2 = 72;
    return {
      x1: cx + r1 * Math.cos(a),
      y1: cy - r1 * Math.sin(a),
      x2: cx + r2 * Math.cos(a),
      y2: cy - r2 * Math.sin(a),
      active: t <= ratio,
    };
  });

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 240 132" className="w-full max-w-[240px]">
        {/* Background track */}
        <path
          d={`M ${startX} ${startY} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="#E6EDF6"
          strokeWidth="10"
          strokeLinecap="round"
        />

        {/* Tick ring */}
        {ticks.map((tk, i) => (
          <line
            key={i}
            x1={tk.x1}
            y1={tk.y1}
            x2={tk.x2}
            y2={tk.y2}
            stroke={tk.active ? '#93C5FD' : '#E2E8F0'}
            strokeWidth="2"
            strokeLinecap="round"
          />
        ))}

        {/* Active Cobalt sweep */}
        {ratio > 0 && (
          <path
            d={`M ${startX} ${startY} A ${r} ${r} 0 ${largeArc} 1 ${endX.toFixed(2)} ${endY.toFixed(2)}`}
            fill="none"
            stroke="#1D63FF"
            strokeWidth="10"
            strokeLinecap="round"
          />
        )}

        <text
          x={cx}
          y={90}
          textAnchor="middle"
          className="fill-[#0F1E36] text-[28px] font-bold tabular-nums"
        >
          {value.toLocaleString('en-IN')}
        </text>
        <text x={cx} y={108} textAnchor="middle" className="fill-[#8395AE] text-[11px] font-medium">
          {label}
        </text>
      </svg>

      <div className="mt-1 flex items-center gap-2 text-xs">
        <span className="rounded-full bg-[#EAF1FF] px-2.5 py-0.5 font-semibold text-[#1D63FF] tabular-nums">
          {pct}% of {goal.toLocaleString('en-IN')} goal
        </span>
        <span className="text-[#526581]">{sublabel}</span>
      </div>
    </div>
  );
}

