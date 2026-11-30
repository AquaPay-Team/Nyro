import React from 'react'

export default function FloatingFilterDateRange({
  label = 'Date Range',
  fromDate,
  onFromDateChange,
  toDate,
  onToDateChange,
  stacked = false,
  fromLabel = 'From Date',
  toLabel = 'To Date',
}) {
  if (stacked) {
    return (
      <div className="space-y-3 pt-0.5">
        <div>
          <label className="block text-xs font-semibold text-inkPrimary mb-1">
            {fromLabel}
          </label>
          <input
            type="date"
            value={fromDate || ''}
            onChange={(e) => onFromDateChange?.(e.target.value)}
            className="w-full h-10 px-3 rounded-lg bg-surface border border-borderDefault text-xs text-inkPrimary focus:outline-none focus:border-[#00B074] focus:ring-1 focus:ring-[#00B074]/30 shadow-2xs transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-inkPrimary mb-1">
            {toLabel}
          </label>
          <input
            type="date"
            value={toDate || ''}
            onChange={(e) => onToDateChange?.(e.target.value)}
            className="w-full h-10 px-3 rounded-lg bg-surface border border-borderDefault text-xs text-inkPrimary focus:outline-none focus:border-[#00B074] focus:ring-1 focus:ring-[#00B074]/30 shadow-2xs transition-colors"
          />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-1.5 pt-0.5">
      {label && (
        <label className="block text-xs font-semibold text-inkPrimary">
          {label}
        </label>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <span className="block text-[11px] text-inkMuted mb-1 font-medium">From</span>
          <div className="relative">
            <input
              type="date"
              value={fromDate || ''}
              onChange={(e) => onFromDateChange?.(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-surface border border-borderDefault text-xs text-inkPrimary focus:outline-none focus:border-[#00B074] focus:ring-1 focus:ring-[#00B074]/30 shadow-2xs transition-colors"
            />
          </div>
        </div>
        <div>
          <span className="block text-[11px] text-inkMuted mb-1 font-medium">To</span>
          <div className="relative">
            <input
              type="date"
              value={toDate || ''}
              onChange={(e) => onToDateChange?.(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-surface border border-borderDefault text-xs text-inkPrimary focus:outline-none focus:border-[#00B074] focus:ring-1 focus:ring-[#00B074]/30 shadow-2xs transition-colors"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
