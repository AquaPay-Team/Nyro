import React from 'react'

export default function MetricDetailsModal({ item, onClose, renderIcon }) {
  if (!item) return null

  const color = item.color || '#2878EA'
  const light = item.light || '#E8F1FF'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="metric-details-title"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 dark:border-borderDefault bg-white dark:bg-surface shadow-2xl"
      >
        <div
          className="flex items-center justify-between gap-3 p-4"
          style={{ backgroundColor: light }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white">
              {renderIcon(item.icon, 21, color)}
            </div>
            <div className="min-w-0">
              <h3 id="metric-details-title" className="text-sm font-bold text-slate-900">
                {item.title} Details
              </h3>
              <p className="text-xs text-slate-600">{item.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/80 text-lg text-slate-600 hover:bg-white cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="space-y-4 p-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-inkMuted">Total Amount</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-inkPrimary tabular-nums">
              {item.amount}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 dark:bg-subtle p-3">
              <p className="text-xs text-slate-500 dark:text-inkMuted">Growth</p>
              <p className="mt-1 text-lg font-bold text-emerald-600">↑ {item.growth}</p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-subtle p-3">
              <p className="text-xs text-slate-500 dark:text-inkMuted">Period</p>
              <p className="mt-1 text-sm font-bold text-slate-800 dark:text-inkPrimary">{item.subtitle}</p>
            </div>
          </div>

          {item.target && (
            <div className="rounded-xl bg-slate-50 dark:bg-subtle p-3 space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 dark:text-inkMuted">Target: {item.target}</span>
                <span className="font-bold text-slate-800 dark:text-inkPrimary">{item.progress}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-borderDefault overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${item.progress}%`, backgroundColor: color }}
                />
              </div>
            </div>
          )}

          <p className="text-xs leading-relaxed text-slate-500 dark:text-inkSecondary">
            {item.description}
          </p>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl py-2.5 text-sm font-semibold text-white hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: color }}
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  )
}
