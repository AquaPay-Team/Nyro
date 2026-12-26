import React from 'react'

export default function ReportToolbar({
  pageSize,
  onPageSizeChange,
  search,
  onSearchChange,
  resultCount = 0,
  onResetFilters,
  onExportCsv,
  showFilterDropdown,
  onToggleFilter,
  hasActiveFilters,
  searchPlaceholder = 'Search by Txn ID',
  children,
}) {
  return (
    <div className="p-4 sm:px-5 sm:py-4 border-b border-borderSubtle flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
      {/* Left side: Show dropdown, Search, and Result counter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs text-inkSecondary">
          <span className="font-medium text-inkSecondary">Show</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange?.(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-surface border border-borderDefault text-xs font-semibold text-inkPrimary focus:outline-none focus:border-[#243C88] cursor-pointer shadow-2xs"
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
            className="h-9 pl-9 pr-3 w-52 sm:w-64 rounded-lg bg-surface border border-borderDefault text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/10 shadow-2xs transition-all"
          />
        </div>

        <span className="text-xs text-inkMuted font-medium tabular-nums">
          {Number(resultCount).toLocaleString()} results
        </span>
      </div>

      {/* Right side: Reset, Export, Filter */}
      <div className="flex flex-wrap items-center gap-2.5 relative">
        <button
          type="button"
          onClick={onResetFilters}
          className="h-9 px-3 rounded-lg text-inkSecondary hover:text-[#243C88] hover:bg-[#EEF2FF]/70 dark:hover:bg-white/5 text-xs font-medium transition-colors cursor-pointer"
        >
          Reset Filters
        </button>

        <button
          type="button"
          onClick={onExportCsv}
          className="h-9 px-4 rounded-lg bg-[#243C88] hover:bg-[#1E3A8A] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm shadow-[#243C88]/20 hover:shadow-md hover:shadow-[#243C88]/25 active:scale-[0.97] transition-all duration-150 cursor-pointer"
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
          className={`h-9 px-4 rounded-lg text-xs font-semibold transition-all duration-150 flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-[0.97] ${
            showFilterDropdown || hasActiveFilters
              ? 'bg-[#0F1E3D] text-white ring-2 ring-[#243C88]/30'
              : 'bg-[#0F1E3D] hover:bg-[#1A2E5A] text-white hover:shadow-md'
          }`}
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          <span>Filter</span>
        </button>

        {children}
      </div>
    </div>
  )
}
