import React from 'react'
import ReportTableRow from './ReportTableRow'
import { Skeleton } from '../../../components/common/SkeletonLoaders'

export default function ReportTable({
  transactions = [],
  isLoading = false,
  isBbpsReport = false,
  isCcReport = false,
  isAddReport = false,
  isRupayReport = false,
  onCopy,
  onCheckStatus,
  onOpenInvoice,
  onPreviewSlip,
  emptyMessage = 'No active transactions found in current settlement cycle',
}) {
  if (isLoading) {
    return (
      <div className="divide-y divide-borderSubtle">
        <div className="p-4 bg-subtle/50 flex items-center justify-between gap-4">
          <Skeleton className="w-24 h-4 rounded-md" />
          <Skeleton className="w-32 h-4 rounded-md hidden md:block" />
          <Skeleton className="w-36 h-4 rounded-md hidden sm:block" />
          <Skeleton className="w-40 h-4 rounded-md" />
          <Skeleton className="w-24 h-4 rounded-md" />
          <Skeleton className="w-16 h-4 rounded-md" />
        </div>
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="p-4 flex items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-[100px]">
              <Skeleton className="w-16 h-3.5 rounded-md" />
              <Skeleton className="w-20 h-2.5 rounded-md" />
            </div>
            <Skeleton className="w-28 h-3.5 rounded-md hidden md:block" />
            <Skeleton className="w-32 h-3.5 rounded-md hidden sm:block" />
            <Skeleton className="w-36 h-3.5 rounded-md" />
            <Skeleton className="w-24 h-3.5 rounded-md" />
            <Skeleton className="w-16 h-5 rounded-full" />
          </div>
        ))}
      </div>
    )
  }

  if (transactions.length === 0) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center px-4">
        <div className="w-12 h-12 rounded-full bg-subtle border border-borderDefault flex items-center justify-center text-inkMuted mb-3">
          <svg className="w-6 h-6 animate-spin text-brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
            <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
          </svg>
        </div>
        <p className="text-[14px] font-semibold text-inkPrimary">Loading transactions...</p>
        <p className="text-xs text-inkMuted mt-1">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs min-w-[850px]">
        <thead className="bg-[#F8FAFC] dark:bg-slate-900/60 text-inkSecondary font-semibold border-b border-borderSubtle">
          <tr>
            {isRupayReport ? (
              <>
                <th className="py-3.5 px-4 font-semibold text-xs text-slate-700 dark:text-slate-300">ID</th>
                <th className="py-3.5 px-4 font-semibold text-xs text-slate-700 dark:text-slate-300">Request By</th>
                <th className="py-3.5 px-4 font-semibold text-xs text-slate-700 dark:text-slate-300">UPI Details</th>
                <th className="py-3.5 px-4 font-semibold text-xs text-slate-700 dark:text-slate-300">API Ref</th>
                <th className="py-3.5 px-4 font-semibold text-xs text-slate-700 dark:text-slate-300">Slip</th>
                <th className="py-3.5 px-4 font-semibold text-xs text-slate-700 dark:text-slate-300">Status</th>
              </>
            ) : (
              <>
                <th className="py-3.5 px-4 font-semibold text-xs text-slate-700 dark:text-slate-300">Date</th>
                <th className="py-3.5 px-4 font-semibold text-xs text-slate-700 dark:text-slate-300">User Details</th>
                <th className="py-3.5 px-4 font-semibold text-xs text-slate-700 dark:text-slate-300">Transaction Details</th>
                <th className="py-3.5 px-4 font-semibold text-xs text-slate-700 dark:text-slate-300">Reference Details</th>
                <th className="py-3.5 px-4 font-semibold text-xs text-slate-700 dark:text-slate-300">Amount</th>
                <th className="py-3.5 px-4 font-semibold text-xs text-slate-700 dark:text-slate-300">Action</th>
              </>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-borderSubtle bg-surface">
          {transactions.map((tx, idx) => (
            <ReportTableRow
              key={tx.id || tx.txnId || idx}
              tx={tx}
              isBbpsReport={isBbpsReport}
              isCcReport={isCcReport}
              isAddReport={isAddReport}
              isRupayReport={isRupayReport}
              onCopy={onCopy}
              onCheckStatus={onCheckStatus}
              onOpenInvoice={onOpenInvoice}
              onPreviewSlip={onPreviewSlip}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}
