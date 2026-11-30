import React from 'react'

export default function LedgerHeader({
  breadcrumbLabel,
  title,
  count = 0,
  isSettlement = false,
  totalCredits = 0,
  totalDebits = 0,
  onBackToDashboard,
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="space-y-1">
        {/* Breadcrumb: Account Statement / [Ledger] */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12.5px] text-inkMuted">
          <span
            className="hover:text-inkPrimary cursor-pointer transition-colors"
            onClick={onBackToDashboard}
          >
            Account Statement
          </span>
          <span>/</span>
          <span className="font-semibold text-brand">{breadcrumbLabel}</span>
        </nav>

        {/* Title Row: [Ledger Title] [ X Entries ] */}
        <div className="flex items-center gap-2.5">
          <h1 className="text-[22px] sm:text-[24px] font-bold tracking-tight text-inkPrimary">
            {title}
          </h1>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-100 dark:border-blue-900/40">
            {count} Entries
          </span>
        </div>
      </div>

      {/* Top Right Summary Badges */}
      <div className="flex items-center gap-3">
        {isSettlement ? (
          <div className="flex items-center gap-3">
            <div className="px-3.5 py-1.5 rounded-xl bg-surface border border-borderDefault flex items-center gap-2 text-xs text-inkSecondary font-medium shadow-2xs">
              <svg className="w-3.5 h-3.5 text-[#00B074]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              <span>Support- <strong className="text-inkPrimary">7777978257</strong></span>
            </div>
            <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 text-xs">
              <span className="text-inkSecondary">Total Credits</span>
              <strong className="text-[#00875A] dark:text-emerald-400 font-bold tabular-nums">
                +₹{totalCredits.toFixed(2)}
              </strong>
            </div>
          </div>
        ) : (
          <>
            <div className="px-3.5 py-2 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 flex items-center gap-2 text-xs">
              <span className="text-inkSecondary">Total Credits</span>
              <strong className="text-brand font-bold tabular-nums">
                +₹{totalCredits.toFixed(2)}
              </strong>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-orange-50/60 dark:bg-orange-950/30 border border-orange-100 dark:border-orange-900/40 flex items-center gap-2 text-xs">
              <span className="text-inkSecondary">Total Debits</span>
              <strong className="text-[#E6552B] font-bold tabular-nums">
                -₹{totalDebits.toFixed(2)}
              </strong>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
