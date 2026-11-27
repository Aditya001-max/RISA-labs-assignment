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

const DOT_TONES = {
  blue: 'bg-[#2563EB]',
  green: 'bg-emerald-600',
  amber: 'bg-amber-500',
  rose: 'bg-rose-600',
};

const TEXT_TONES = {
  blue: 'text-[#2563EB]',
  green: 'text-emerald-700',
  amber: 'text-amber-700',
  rose: 'text-rose-700',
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
    <button
      type="button"
      onClick={onClick}
      className="surface-card surface-card-interactive group flex w-full flex-col justify-between p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
    >
      <div className="flex w-full items-start justify-between gap-2">
        <div>
          <p className="text-[13px] font-medium text-[#737373]">{title}</p>
          <p className="mt-0.5 text-[11px] text-[#A3A3A3]">{subtitle}</p>
        </div>
        <ArrowUpRight className="h-4 w-4 shrink-0 text-[#A3A3A3] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#171717]" />
      </div>

      <div className="mt-5 flex w-full items-end justify-between gap-3">
        <p className="text-[28px] font-semibold leading-none tracking-tight text-[#171717] tabular-nums">
          {value}
        </p>

        {variant === 'bars' ? (
          <div className="flex h-7 items-end gap-[3px]" aria-hidden="true">
            {bars.map((h, i) => (
              <span
                key={i}
                style={{ height: `${Math.max(20, Math.min(100, h))}%` }}
                className={`w-1 rounded-full transition-colors ${i >= bars.length - 3 ? 'bg-[#2563EB]' : 'bg-[#EAEAEA]'
                  }`}
              />
            ))}
          </div>
        ) : (
          <svg viewBox="0 0 80 28" className="h-7 w-20 shrink-0" aria-hidden="true">
            <path
              d="M2,22 Q16,10 28,18 T52,12 T78,6"
              fill="none"
              stroke="#2563EB"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>

      <div className="mt-4 flex items-center gap-1.5 border-t border-[#EAEAEA] pt-3">
        <span className={`h-1.5 w-1.5 rounded-full ${DOT_TONES[pillTone]}`} aria-hidden="true" />
        <span className={`text-[12px] font-medium ${TEXT_TONES[pillTone]}`}>{pillText}</span>
      </div>
    </button>
  );
}
