import React from 'react'

export default function FilterDateRangeField({
  label = 'Date Range',
  fromDate,
  onFromDateChange,
  toDate,
  onToDateChange,
  fromLabel = 'From',
  toLabel = 'To',
}) {
  return (
    <div className="space-y-1.5 pt-2">
      {label && (
        <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
          {label}
        </label>
      )}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <span className="block text-[10.5px] text-slate-400 mb-1">{fromLabel}</span>
          <input
            type="date"
            value={fromDate || ''}
            onChange={(e) => onFromDateChange?.(e.target.value)}
            className="w-full h-10 px-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500 shadow-2xs transition-colors"
          />
        </div>
        <div>
          <span className="block text-[10.5px] text-slate-400 mb-1">{toLabel}</span>
          <input
            type="date"
            value={toDate || ''}
            onChange={(e) => onToDateChange?.(e.target.value)}
            className="w-full h-10 px-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500 shadow-2xs transition-colors"
          />
        </div>
      </div>
    </div>
  )
}
