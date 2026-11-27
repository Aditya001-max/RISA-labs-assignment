'use client';

import React from 'react';
import { ArrowUpRight } from 'lucide-react';

interface SparkCardProps {
  title: string;
  subtitle: string;
  value: string;
  pillText: string;
  pillTone?: 'blue' | 'green' | 'amber' | 'rose';
  variant?: 'bars' | 'wave';
  bars?: number[];
  onClick?: () => void;
}

const TONE_MAP = {
  blue: 'bg-[#EAF1FF] text-[#1D63FF]',
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  rose: 'bg-rose-50 text-rose-700',
};

export function SparkCard({
  title,
  subtitle,
  value,
  pillText,
  pillTone = 'blue',
  variant = 'bars',
  bars = [38, 52, 46, 68, 84, 72, 92, 65, 78, 88],
  onClick,
}: SparkCardProps) {
  return (
    <div
      onClick={onClick}
      className={`bento-card flex flex-col justify-between p-4 transition ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:border-[#C7D7F2]' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[#0F1E36]">{title}</p>
          <p className="mt-0.5 text-[11px] text-[#8395AE]">{subtitle}</p>
        </div>
        <span
          className={`inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#F8FAFD] text-[#526581] border border-[#E6EDF6]`}
        >
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        {variant === 'bars' ? (
          <div className="flex h-9 items-end gap-1">
            {bars.map((h, i) => (
              <span
                key={i}
                style={{ height: `${Math.max(18, Math.min(100, h))}%` }}
                className={`w-1.5 rounded-full ${
                  i >= bars.length - 3 ? 'bg-[#1D63FF]' : 'bg-[#DCE7F7]'
                }`}
              />
            ))}
          </div>
        ) : (
          <svg viewBox="0 0 90 32" className="h-8 w-24">
            <path
              d="M2,24 Q16,10 28,20 T54,13 T88,8"
              fill="none"
              stroke="#1D63FF"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        )}

        <div className="text-right">
          <div className="rounded-xl bg-[#F8FAFD] px-2.5 py-1.5 border border-[#E6EDF6]">
            <p className="text-lg font-bold leading-none text-[#0F1E36] tabular-nums">{value}</p>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${TONE_MAP[pillTone]}`}>
          {pillText}
        </span>
      </div>
    </div>
  );
}

