'use client';

import React from 'react';

interface DailyPoint {
  date: string;
  spend_inr: number;
  sessions: number;
  registrations: number;
  checkins: number;
}

export function TrendChart({ data }: { data: DailyPoint[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-2xl border border-dashed border-[#E6EDF6] bg-[#F8FAFD] text-sm text-[#8395AE]">
        No daily activity recorded up to this snapshot date.
      </div>
    );
  }

  const maxRegs = Math.max(1, ...data.map((d) => d.registrations));
  const maxCheckins = Math.max(1, ...data.map((d) => d.checkins));
  const maxVal = Math.max(maxRegs, maxCheckins, 20);
  const width = 720;
  const height = 200;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const stepX = data.length > 1 ? chartW / (data.length - 1) : chartW;

  const coords = data.map((d, i) => ({
    x: padL + i * stepX,
    y: padT + chartH - (d.registrations / maxVal) * chartH,
  }));

  const regPoints = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length > 0
      ? `M ${coords[0].x.toFixed(1)},${(padT + chartH).toFixed(1)} ` +
        coords.map((p) => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') +
        ` L ${coords[coords.length - 1].x.toFixed(1)},${(padT + chartH).toFixed(1)} Z`
      : '';

  const firstDate = data[0]?.date ?? '';
  const midDate = data[Math.floor(data.length / 2)]?.date ?? '';
  const lastDate = data[data.length - 1]?.date ?? '';

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-52 w-full min-w-[520px]">
        <defs>
          <linearGradient id="cobaltArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1D63FF" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#1D63FF" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const y = padT + chartH - frac * chartH;
          const label = Math.round(frac * maxVal);
          return (
            <g key={frac}>
              <line x1={padL} x2={width - padR} y1={y} y2={y} stroke="#EEF3FA" strokeDasharray="3 4" />
              <text x={padL - 8} y={y + 3} textAnchor="end" className="fill-[#8395AE] text-[10px] tabular-nums">
                {label}
              </text>
            </g>
          );
        })}

        {/* Soft gradient fill under registration curve */}
        {areaPath && <path d={areaPath} fill="url(#cobaltArea)" />}

        {/* Check-in spikes (Apr 12-13) as pill bars */}
        {data.map((d, i) => {
          if (d.checkins <= 0) return null;
          const x = padL + i * stepX;
          const barH = (d.checkins / maxVal) * chartH;
          return (
            <rect
              key={`chk-${d.date}`}
              x={x - 4}
              y={padT + chartH - barH}
              width={8}
              height={barH}
              rx={4}
              className="fill-emerald-500/85"
            >
              <title>{`${d.date}: ${d.checkins} valid check-ins`}</title>
            </rect>
          );
        })}

        {/* Daily external registrations smooth curve */}
        <polyline
          fill="none"
          stroke="#1D63FF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={regPoints}
        />

        {/* X-axis labels */}
        <text x={padL} y={height - 6} textAnchor="start" className="fill-[#8395AE] text-[10px]">
          {firstDate}
        </text>
        <text x={padL + chartW / 2} y={height - 6} textAnchor="middle" className="fill-[#8395AE] text-[10px]">
          {midDate}
        </text>
        <text x={width - padR} y={height - 6} textAnchor="end" className="fill-[#8395AE] text-[10px]">
          {lastDate}
        </text>
      </svg>

      <div className="mt-2 flex items-center gap-5 text-xs text-[#526581]">
        <span className="flex items-center gap-2">
          <span className="inline-block h-2 w-4 rounded-full bg-[#1D63FF]" /> Daily External Registrations
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" /> Valid External Check-ins
        </span>
      </div>
    </div>
  );
}
