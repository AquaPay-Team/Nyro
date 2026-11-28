import { useState } from 'react'

export default function TransferReturnView({ onBackToDashboard, onShowToast }) {
  const [pageSize, setPageSize] = useState('10')
  const [search, setSearch] = useState('')

  return (
    <div className="space-y-6">
      {/* Header matching media_1795697173363_703d1533.jpg */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="space-y-1">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px]">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="text-inkSecondary hover:text-brand font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4 text-brand shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              <span>Dashboard</span>
            </button>
            <span className="text-inkMuted">·</span>
            <span className="font-semibold text-brand">TR Report</span>
          </nav>
          <div className="flex items-center gap-3">
            <h1 className="text-[24px] font-bold tracking-tight text-inkPrimary">Dashboard</h1>
            <button
              type="button"
              onClick={onBackToDashboard}
              className="text-xs px-2.5 py-1 rounded-md bg-subtle hover:bg-surface border border-borderDefault text-inkSecondary hover:text-inkPrimary transition-colors flex items-center gap-1 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              <span>Back to Overview</span>
            </button>
          </div>
        </div>

        {/* Support Phone Contact */}
        <div className="flex items-center gap-1.5 text-[12.5px] text-inkSecondary">
          <svg className="w-3.5 h-3.5 text-[#E6552B] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
          <span>
            Support- <strong className="font-semibold text-inkPrimary tabular-nums">7777978257</strong>
          </span>
        </div>
      </div>

      {/* Main Table Card matching media_1795697173363_703d1533.jpg */}
      <div className="bg-surface border border-borderDefault rounded-2xl shadow-sm overflow-hidden">
        {/* Controls Row: Show [10] Search [ ] Reset Filters, Export, Filter */}
        <div className="p-4 sm:p-5 border-b border-borderSubtle flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-inkSecondary">
              <span>Show</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value)}
                className="h-8 px-2 rounded-lg bg-subtle border border-borderDefault text-xs font-semibold text-inkPrimary focus:outline-none"
              >
                <option value="10">10</option>
                <option value="25">25</option>
                <option value="50">50</option>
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
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                className="h-8 pl-8 pr-3 w-40 sm:w-56 rounded-lg bg-subtle border border-borderDefault text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:bg-surface focus:border-brand"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSearch('')
                onShowToast?.('Filters reset')
              }}
              className="h-8 px-3 rounded-lg border border-borderDefault bg-surface text-inkSecondary hover:text-inkPrimary text-xs font-medium hover:bg-subtle transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={() => onShowToast?.('Exporting Transfer Return Report to CSV...')}
              className="h-8 px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={() => onShowToast?.('Filter dialog opened')}
              className="h-8 px-3 rounded-lg border border-borderDefault bg-surface text-inkSecondary hover:text-inkPrimary text-xs font-medium hover:bg-subtle transition-colors flex items-center gap-1 cursor-pointer"
            >
              <span>Filter</span>
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="7" y1="12" x2="17" y2="12" />
                <line x1="10" y1="18" x2="14" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* Empty / Loading State matching media_1795697173363_703d1533.jpg */}
        <div className="py-20 flex flex-col items-center justify-center text-center px-4">
          <div className="w-12 h-12 rounded-full bg-subtle border border-borderDefault flex items-center justify-center text-inkMuted mb-3">
            <svg className="w-6 h-6 animate-spin text-brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
              <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-[14px] font-semibold text-inkPrimary">Loading transactions...</p>
          <p className="text-xs text-inkMuted mt-1">No active transfer return requests found in current settlement cycle</p>
        </div>
      </div>
    </div>
  )
}
