'use client';

import React from 'react';

interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

interface DonutCardProps {
  title: string;
  totalLabel: string;
  totalValue: number;
  segments: DonutSegment[];
}

export function DonutCard({ title, totalLabel, totalValue, segments }: DonutCardProps) {
  const sum = Math.max(
    1,
    segments.reduce((acc, s) => acc + s.value, 0)
  );
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="bento-card flex flex-col justify-between p-5">
      <h3 className="text-sm font-bold text-[#0F1E36]">{title}</h3>

      <div className="my-3 flex items-center justify-center">
        <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="#EEF3FA"
            strokeWidth="12"
          />
          {segments.map((seg) => {
            const dash = (seg.value / sum) * circumference;
            const el = (
              <circle
                key={seg.label}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="12"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
                strokeLinecap="round"
              />
            );
            offset += dash;
            return el;
          })}
          <g className="rotate-90 origin-center">
            <text
              x="60"
              y="54"
              textAnchor="middle"
              className="fill-[#8395AE] text-[9px] font-medium"
            >
              {totalLabel}
            </text>
            <text
              x="60"
              y="70"
              textAnchor="middle"
              className="fill-[#0F1E36] text-[15px] font-bold tabular-nums"
            >
              {totalValue.toLocaleString('en-IN')}
            </text>
          </g>
        </svg>
      </div>

      <div className="space-y-1.5 text-xs">
        {segments.map((seg) => {
          const pct = Math.round((seg.value / sum) * 100);
          return (
            <div key={seg.label} className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[#526581]">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                {seg.label}
              </span>
              <span className="font-semibold text-[#0F1E36] tabular-nums">
                {pct}% ({seg.value.toLocaleString('en-IN')})
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

