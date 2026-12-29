import React from 'react'

const NYRO_CARD_ACCENTS = [
  { color: '#2E489E', bg: 'rgba(46, 72, 158, 0.10)' }, // Royal Cobalt (logo ribbon)
  { color: '#0F1E3D', bg: 'rgba(15, 30, 61, 0.08)' },  // Midnight Navy (logo pillars)
  { color: '#E6552B', bg: 'rgba(230, 85, 43, 0.10)' }, // Vermilion Orange (logo fold)
  { color: '#3B56A9', bg: 'rgba(59, 86, 169, 0.10)' }, // Slate Cobalt
]

export default function CycleBenchmarksPanel({
  primaryMetric,
  benchmarks = [],
  onSelectMetric,
  renderIcon,
}) {
  return (
    <div className="rounded-xl border border-borderSubtle bg-subtle/30 p-3.5 sm:p-4 flex flex-col gap-3">
      {/* Primary Hero Benchmark Card (MTD) inspired by the folded NYRO logo */}
      {primaryMetric && (
        <div
          className="rounded-xl p-4 text-white relative overflow-hidden shadow-md"
          style={{
            background:
              'linear-gradient(135deg, #0F1E3D 0%, #1B2F63 58%, #2E489E 100%)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          {/* Signature NYRO top-right folded triangle accent */}
          <svg
            aria-hidden="true"
            viewBox="0 0 64 64"
            className="pointer-events-none absolute top-0 right-0 w-16 h-16 opacity-90"
          >
            <polygon points="18,0 64,0 64,46" fill="#E6552B" fillOpacity="0.22" />
            <polygon points="40,0 64,0 64,24" fill="#E6552B" />
          </svg>

          {/* Subtle diagonal ribbon echoing the 'N' emblem */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -right-6 w-28 h-48 rotate-[-28deg] bg-white/[0.04]"
          />

          {/* Top Row: Icon + MTD Primary + Growth Pill */}
          <div className="relative flex items-start justify-between gap-2 pr-6">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-white/15 border border-white/15 flex items-center justify-center shrink-0">
                {renderIcon(primaryMetric.icon, 18, '#FFFFFF')}
              </div>
              <div className="min-w-0">
                <span className="block text-[13px] font-bold tracking-wide text-white">
                  {primaryMetric.title}
                </span>
                <p className="text-[10.5px] text-white/75 truncate mt-0.5">
                  {primaryMetric.subtitle}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-white/15 border border-white/15 text-white text-[10px] font-bold shrink-0">
              <span>↑</span>
              <span>{primaryMetric.growth}</span>
            </span>
          </div>

          {/* Middle Row: Hero Value + Details CTA */}
          <div className="relative mt-4 flex items-center justify-between gap-2">
            <p className="text-[22px] sm:text-[24px] font-bold tracking-tight text-white tabular-nums leading-none">
              {primaryMetric.amount}
            </p>
            <button
              type="button"
              onClick={() => onSelectMetric?.(primaryMetric)}
              className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#EEF2FF] text-[#0F1E3D] text-[11px] font-bold transition-colors cursor-pointer shadow-xs shrink-0 flex items-center gap-1"
            >
              <span>Details</span>
              <span>→</span>
            </button>
          </div>

          {/* Target Footer + Progress Bar */}
          <div className="relative mt-3.5 space-y-1.5">
            <p className="text-[10.5px] text-white/75 font-medium tabular-nums">
              Target: {primaryMetric.target} <span className="mx-1">•</span> {primaryMetric.progress}%
            </p>
            <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${primaryMetric.progress}%`,
                  background: 'linear-gradient(90deg, #6A8BFA 0%, #E6552B 100%)',
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* 2x2 Benchmark Grid using NYRO logo accents */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {benchmarks.map((item, idx) => {
          const accent = NYRO_CARD_ACCENTS[idx % NYRO_CARD_ACCENTS.length]
          return (
            <div
              key={item.title}
              className="rounded-xl border border-borderDefault bg-surface p-3 flex flex-col justify-between gap-2.5 shadow-2xs transition duration-150 hover:shadow-sm hover:border-brand/35"
              style={{ boxShadow: `inset 3px 0 0 0 ${accent.color}` }}
            >
              {/* Top Icon + Growth Pill */}
              <div className="flex items-center justify-between gap-1.5 pl-1">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: accent.bg }}
                >
                  {renderIcon(item.icon, 16, accent.color)}
                </div>

                <span
                  className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-semibold leading-4"
                  style={{
                    backgroundColor: 'rgba(46, 72, 158, 0.08)',
                    color: '#2E489E',
                  }}
                >
                  <span>↑</span>
                  <span>{item.growth}</span>
                </span>
              </div>

              {/* Title + Subtitle + Amount */}
              <div className="space-y-0.5 pl-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[12px] font-bold text-inkPrimary">
                    {item.title}
                  </span>
                  <span className="text-[10px] text-inkMuted truncate">
                    {item.subtitle}
                  </span>
                </div>
                <p className="text-[15px] font-bold text-inkPrimary tabular-nums tracking-tight">
                  {item.amount}
                </p>
              </div>

              {/* Footer Inspect Action */}
              <button
                type="button"
                onClick={() => onSelectMetric?.(item)}
                className="pl-1 pt-1.5 border-t border-borderSubtle flex items-center justify-between text-[10.5px] font-semibold text-brand cursor-pointer hover:underline"
              >
                <span>Details</span>
                <span>→</span>
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
