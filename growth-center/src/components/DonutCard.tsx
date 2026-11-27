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
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="surface-card flex h-full flex-col justify-between p-6">
      <div>
        <h3 className="text-[15px] font-semibold tracking-tight text-[#171717]">{title}</h3>
        <p className="mt-0.5 text-xs text-[#737373]">Verified gate attribution share</p>
      </div>

      <div className="my-5 flex items-center justify-center">
        <svg viewBox="0 0 120 120" className="h-36 w-36 -rotate-90">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="#F2F2EF"
            strokeWidth="10"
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
                strokeWidth="10"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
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
              className="fill-[#737373] text-[9px] font-medium"
            >
              {totalLabel}
            </text>
            <text
              x="60"
              y="71"
              textAnchor="middle"
              className="fill-[#171717] text-[15px] font-semibold tabular-nums"
            >
              {totalValue.toLocaleString('en-IN')}
            </text>
          </g>
        </svg>
      </div>

      <div className="space-y-2.5 border-t border-[#EAEAEA] pt-4 text-xs">
        {segments.map((seg) => {
          const pct = Math.round((seg.value / sum) * 100);
          return (
            <div key={seg.label} className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-[#525252]">
                <span
                  className="inline-block h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate">{seg.label}</span>
              </span>
              <span className="shrink-0 font-medium text-[#171717] tabular-nums">
                {pct}% · {seg.value.toLocaleString('en-IN')}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
