import React from 'react'

export default function ReportToolbar({
  pageSize,
  onPageSizeChange,
  search,
  onSearchChange,
  resultCount = 1811,
  onResetFilters,
  onExportCsv,
  showFilterDropdown,
  onToggleFilter,
  statusFilter,
  dateRange,
  hasActiveFilters,
  searchPlaceholder = 'Search by Txn ID',
  children,
}) {
  return (
    <div className="p-4 sm:p-5 border-b border-borderSubtle flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      {/* Left side: Show dropdown & Search */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs text-inkSecondary">
          <span className="font-medium text-slate-600 dark:text-slate-400">Show</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange?.(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-surface border border-borderDefault text-xs font-semibold text-inkPrimary focus:outline-none focus:border-brand cursor-pointer shadow-2xs"
          >
            <option value="10">10</option>
            <option value="25">25</option>
            <option value="50">50</option>
            <option value="100">100</option>
          </select>
        </div>

        <div className="relative">
          <svg
            className="w-4 h-4 text-inkMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-9 pl-9 pr-3 w-52 sm:w-64 rounded-lg bg-surface border border-borderDefault text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-brand shadow-2xs transition-all"
          />
        </div>
      </div>

      {/* Right side: Result counter + Action buttons */}
      <div className="flex flex-wrap items-center gap-2.5 relative">
        {/* Results Counter matching screenshot */}
        <span className="text-xs text-slate-500 font-medium mr-2">
          {Number(resultCount).toLocaleString()} results
        </span>

        <button
          type="button"
          onClick={onResetFilters}
          className="h-9 px-3.5 rounded-lg border border-borderDefault bg-surface text-inkSecondary hover:text-inkPrimary text-xs font-medium hover:bg-subtle transition-colors cursor-pointer shadow-2xs"
        >
          Reset Filters
        </button>

        <button
          type="button"
          onClick={onExportCsv}
          className="h-9 px-4 rounded-lg bg-[#243C88] hover:bg-[#1E3A8A] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          <span>Export</span>
        </button>

        <button
          type="button"
          onClick={onToggleFilter}
          className={`h-9 px-3.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs ${
            showFilterDropdown || hasActiveFilters
              ? 'bg-[#243C88] text-white ring-2 ring-blue-300 dark:ring-blue-800'
              : 'bg-[#0F1E3D] hover:bg-[#1A2E5A] text-white'
          }`}
        >
          <span>Filter</span>
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="4" y1="6" x2="20" y2="6" />
            <line x1="7" y1="12" x2="17" y2="12" />
            <line x1="10" y1="18" x2="14" y2="18" />
          </svg>
        </button>

        {children}
      </div>
    </div>
  )
}
