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

  const cx = 120;
  const cy = 108;
  const r = 84;
  const startX = cx - r;
  const startY = cy;
  const angle = Math.PI * (1 - ratio);
  const endX = cx + r * Math.cos(angle);
  const endY = cy - r * Math.sin(angle);

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 240 124" className="w-full max-w-[230px]" aria-label={`${label}: ${value} of ${goal}`}>
        {/* Clean subtle track */}
        <path
          d={`M ${startX} ${startY} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="#EAEAEA"
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* Restrained Cobalt progress sweep */}
        {ratio > 0 && (
          <path
            d={`M ${startX} ${startY} A ${r} ${r} 0 0 1 ${endX.toFixed(2)} ${endY.toFixed(2)}`}
            fill="none"
            stroke="#2563EB"
            strokeWidth="8"
            strokeLinecap="round"
          />
        )}

        <text
          x={cx}
          y={84}
          textAnchor="middle"
          className="fill-[#171717] text-[30px] font-semibold tracking-tight tabular-nums"
        >
          {value.toLocaleString('en-IN')}
        </text>
        <text x={cx} y={104} textAnchor="middle" className="fill-[#737373] text-[11px]">
          {label}
        </text>
      </svg>

      <div className="mt-1 flex items-center gap-2 text-xs">
        <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 font-medium text-[#2563EB] tabular-nums">
          {pct}% of {goal.toLocaleString('en-IN')}
        </span>
        <span className="text-[#737373]">{sublabel}</span>
      </div>
    </div>
  );
}
