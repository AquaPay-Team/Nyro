import React from 'react'

export default function CycleBenchmarksPanel({
  primaryMetric,
  benchmarks = [],
  onSelectMetric,
  renderIcon,
}) {
  return (
    <div className="rounded-[18px] border border-slate-200/70 bg-white/90 p-3.5 shadow-[0_2px_9px_rgba(50,80,140,0.035)] sm:p-4 dark:border-borderDefault dark:bg-surface flex flex-col gap-3">
      {/* Primary Hero Benchmark Card (MTD Primary) using original app blue theme */}
      {primaryMetric && (
        <div
          className="rounded-[16px] p-4 text-white relative overflow-hidden shadow-md"
          style={{
            background:
              'radial-gradient(110% 100% at 95% 15%, rgba(67, 198, 167, 0.25) 0%, rgba(40, 120, 234, 0.35) 45%, transparent 75%), linear-gradient(135deg, #93b8fdff 0%, #bdd2f8ff 55%, #DDE9FF 100%)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
          }}
        >
          {/* Top Row: Icon + MTD Primary + Growth Pill */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#E4F8F1] flex items-center justify-center shrink-0">
                {renderIcon(primaryMetric.icon, 18, '#243C88')}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[13px] font-bold tracking-wide text-white">
                    {primaryMetric.title}
                  </span>
                </div>
                <p className="text-[10.5px] text-blue-100 truncate mt-0.5">
                  {primaryMetric.subtitle}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold shrink-0 shadow-xs">
              <span>↑</span>
              <span>{primaryMetric.growth}</span>
            </span>
          </div>

          {/* Middle Row: Hero Value + Details CTA */}
          <div className="mt-3.5 flex items-center justify-between gap-2">
            <p className="text-[22px] sm:text-[24px] font-bold tracking-tight text-white tabular-nums leading-none">
              {primaryMetric.amount}
            </p>
            <button
              type="button"
              onClick={() => onSelectMetric?.(primaryMetric)}
              className="px-3 py-1.5 rounded-lg bg-white hover:bg-blue-50 text-[#243C88] text-[11px] font-bold transition-colors cursor-pointer shadow-xs shrink-0 flex items-center gap-1"
            >
              <span>Details</span>
              <span>→</span>
            </button>
          </div>

          {/* Target Footer + Progress Bar */}
          <div className="mt-3 space-y-1.5">
            <p className="text-[10.5px] text-blue-100 font-medium tabular-nums">
              Target: {primaryMetric.target} <span className="mx-1">•</span> {primaryMetric.progress}%
            </p>
            <div className="w-full h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${primaryMetric.progress}%`,
                  background: 'linear-gradient(90deg, #90a8f7a9 0%, #4cade6ff 100%)',
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* 2x2 Benchmark Grid matching original card colors & left-border accents */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {benchmarks.map((item) => (
          <div
            key={item.title}
            className="rounded-[16px] border border-slate-200/70 bg-white/95 dark:border-borderDefault dark:bg-subtle/40 p-3 flex flex-col justify-between gap-2.5 shadow-[0_2px_9px_rgba(50,80,140,0.035)] transition duration-200 hover:shadow-md"
            style={{ borderLeft: `3px solid ${item.color}70` }}
          >
            {/* Top Icon + Growth Pill */}
            <div className="flex items-center justify-between gap-1.5">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: item.light }}
              >
                {renderIcon(item.icon, 16, item.color)}
              </div>

              <span className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold leading-4 text-emerald-700">
                <span>↑</span>
                <span>{item.growth}</span>
              </span>
            </div>

            {/* Title + Subtitle + Amount */}
            <div className="space-y-0.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[12px] font-bold text-slate-800 dark:text-inkPrimary">
                  {item.title}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-inkMuted truncate">
                  {item.subtitle}
                </span>
              </div>
              <p className="text-[15px] font-bold text-slate-800 dark:text-inkPrimary tabular-nums tracking-tight">
                {item.amount}
              </p>
            </div>

            {/* Footer Inspect Action */}
            <button
              type="button"
              onClick={() => onSelectMetric?.(item)}
              className="pt-1.5 border-t border-slate-100 dark:border-borderSubtle flex items-center justify-between text-[10.5px] font-semibold cursor-pointer hover:underline"
              style={{ color: item.color }}
            >
              <span>Details</span>
              <span>→</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
