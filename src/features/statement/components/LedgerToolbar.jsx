import React from 'react'

export default function LedgerToolbar({
  pageSize,
  onPageSizeChange,
  search,
  onSearchChange,
  isSettlement = false,
  onResetFilters,
  onExportCsv,
  filterRef,
  isFilterOpen,
  onToggleFilter,
  activeFiltersCount = 0,
  children,
}) {
  return (
    <div className="p-4 sm:p-5 border-b border-borderSubtle flex flex-col md:flex-row md:items-center md:justify-between gap-3">
      {/* Page Size & Search */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 text-xs text-inkSecondary">
          <span>Show</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange?.(e.target.value)}
            className="h-8 px-2 rounded-lg bg-subtle border border-borderDefault text-xs font-semibold text-inkPrimary focus:outline-none"
          >
            <option value="10">10</option>
            <option value="25">25</option>
            <option value="50">50</option>
            <option value="100">100</option>
          </select>
        </div>

        <div className="relative">
          <svg className="w-3.5 h-3.5 text-inkMuted absolute left-2.5 top-1/2 -translate-y-1/2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder={isSettlement ? "Search..." : "Search TXN ID, name, remark..."}
            className="h-8 pl-8 pr-3 w-48 sm:w-72 rounded-lg bg-subtle border border-borderDefault text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:bg-surface focus:border-brand"
          />
        </div>
      </div>

      {/* Action Buttons: Reset, Export, Filter */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onResetFilters}
          className="h-8 px-3 rounded-lg border border-borderDefault bg-surface text-inkSecondary hover:text-inkPrimary text-xs font-medium hover:bg-subtle transition-colors cursor-pointer"
        >
          Reset Filters
        </button>

        <button
          type="button"
          onClick={onExportCsv}
          className={`h-8 px-3.5 rounded-lg text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer ${
            isSettlement
              ? 'bg-[#00B074] hover:bg-[#009e68]'
              : 'bg-[#1E3A8A] hover:bg-[#1E40AF]'
          }`}
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          <span>Export</span>
        </button>

        {/* Floating Filter Button & Container */}
        <div ref={filterRef} className="relative">
          <button
            type="button"
            onClick={onToggleFilter}
            className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs ${
              isFilterOpen || activeFiltersCount > 0
                ? isSettlement
                  ? 'bg-[#00B074] text-white ring-2 ring-emerald-300 dark:ring-emerald-800'
                  : 'bg-[#243C88] text-white ring-2 ring-blue-300 dark:ring-blue-800'
                : 'bg-[#0F1E3D] hover:bg-[#1A2E5A] text-white'
            }`}
            aria-expanded={isFilterOpen}
            aria-label="Filter transactions"
          >
            <span>Filter</span>
            {activeFiltersCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#E6552B] text-[10px] text-white font-bold leading-none">
                {activeFiltersCount}
              </span>
            )}
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="7" y1="12" x2="17" y2="12" />
              <line x1="10" y1="18" x2="14" y2="18" />
            </svg>
          </button>

          {children}
        </div>
      </div>
    </div>
  )
}
