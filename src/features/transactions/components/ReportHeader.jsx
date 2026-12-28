import React from 'react'

export default function ReportHeader({
  reportTitle = 'All Transaction Report',
  totalRecords,
  onBackToDashboard,
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="space-y-1">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-inkMuted">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="hover:text-[#243C88] transition-colors cursor-pointer"
          >
            Home
          </button>
          <span>/</span>
          <span>Transaction Report</span>
          <span>/</span>
          <span className="font-semibold text-inkPrimary">{reportTitle}</span>
        </nav>

        {/* Title + pill count + Back button */}
        <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-inkPrimary">
            {reportTitle}
          </h1>
          {totalRecords !== undefined && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EEF2FF] text-[#243C88] dark:bg-blue-950/50 dark:text-blue-300 border border-[#243C88]/15 tabular-nums">
              {Number(totalRecords).toLocaleString()} total records
            </span>
          )}
          <button
            type="button"
            onClick={onBackToDashboard}
            className="text-xs px-3 py-1 rounded-full bg-surface hover:bg-[#EEF2FF] border border-borderDefault hover:border-[#243C88]/30 text-inkSecondary hover:text-[#243C88] transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs font-medium"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            <span>Back to Overview</span>
          </button>
        </div>

        <p className="text-xs text-inkMuted">
          Here you will see all transaction records.
        </p>
      </div>

      {/* Support Phone Contact */}
      <div className="flex items-center gap-1.5 text-[12.5px] text-inkSecondary shrink-0">
        <svg className="w-3.5 h-3.5 text-[#243C88] dark:text-blue-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
        <span>
          Support- <strong className="font-semibold text-inkPrimary tabular-nums">7777978257</strong>
        </span>
      </div>
    </div>
  )
}
