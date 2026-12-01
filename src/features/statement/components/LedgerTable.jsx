import React from 'react'
import LedgerTableRow from './LedgerTableRow'

export default function LedgerTable({
  entries = [],
  onCopy,
  isLoading = false,
  isSettlement = false,
  emptyMessage = 'No active statement entries found matching criteria',
}) {
  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center px-4">
        <div className="w-12 h-12 rounded-full bg-subtle border border-borderDefault flex items-center justify-center text-inkMuted mb-3">
          <svg className="w-6 h-6 animate-spin text-brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
            <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
          </svg>
        </div>
        <p className="text-[14px] font-semibold text-inkPrimary">Loading transactions...</p>
        <p className="text-xs text-inkMuted mt-1">
          No active transfer return requests found in current settlement cycle
        </p>
      </div>
    )
  }

  if (entries.length === 0) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center px-4">
        <div className="w-12 h-12 rounded-full bg-subtle border border-borderDefault flex items-center justify-center text-inkMuted mb-3">
          <svg className="w-6 h-6 text-inkMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="M7 15h0M2 9.5h20" />
          </svg>
        </div>
        <p className="text-[14px] font-semibold text-inkPrimary">No transactions found</p>
        <p className="text-xs text-inkMuted mt-1">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="bg-[#FAFBFD] dark:bg-slate-800/40 text-inkSecondary font-semibold border-b border-borderSubtle">
          <tr>
            <th className="py-3 px-4 w-[110px] text-xs font-semibold text-inkPrimary">
              Date
            </th>
            <th className="py-3 px-4 min-w-[380px] text-xs font-semibold text-inkPrimary">
              Description
            </th>
            <th className="py-3 px-4 w-[110px] text-center text-xs font-semibold text-inkPrimary">
              Status
            </th>
            <th className="py-3 px-4 w-[100px] text-center text-xs font-semibold text-inkPrimary">
              Opening
            </th>
            <th className="py-3 px-4 w-[110px] text-center text-xs font-semibold text-inkPrimary">
              Credit
            </th>
            <th className="py-3 px-4 w-[100px] text-center text-xs font-semibold text-inkPrimary">
              Debit
            </th>
            <th className="py-3 px-4 w-[100px] text-center text-xs font-semibold text-inkPrimary">
              Closing
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-borderSubtle">
          {entries.map((row) => (
            <LedgerTableRow key={row.id} row={row} onCopy={onCopy} isSettlement={isSettlement} />
          ))}
        </tbody>
      </table>
    </div>
  )
}
