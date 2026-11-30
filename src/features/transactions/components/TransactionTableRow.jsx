import React from 'react'

export default function TransactionTableRow({ tx, onSelect, onCopy }) {
  const isCredit = tx.type === 'credit' || String(tx.amount).startsWith('+')

  return (
    <tr
      onClick={() => onSelect?.(tx)}
      className="hover:bg-slate-50/80 dark:hover:bg-white/[0.03] transition-colors cursor-pointer group"
    >
      {/* BENEFICIARY / REFERENCE */}
      <td className="py-4 px-5 sm:px-6 whitespace-nowrap">
        <div className="flex items-center gap-3">
          <div
            className={`size-9 rounded-xl flex items-center justify-center shrink-0 ${
              isCredit
                ? 'bg-[#EAF8F1] dark:bg-emerald-950/40 text-[#10B981]'
                : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
            }`}
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              {isCredit ? (
                <path d="M12 5v14M19 12l-7 7-7-7" />
              ) : (
                <path d="M12 19V5M5 12l7-7 7 7" />
              )}
            </svg>
          </div>
          <div>
            <div className="font-bold text-slate-900 dark:text-white text-[14px] group-hover:text-[#2E489E] dark:group-hover:text-blue-400 transition-colors">
              {tx.name}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
              {tx.refNote && <span>{tx.refNote}</span>}
              {tx.refNote && <span>·</span>}
              <span>{tx.timestamp}</span>
            </div>
          </div>
        </div>
      </td>

      {/* TRANSACTION ID / UTR */}
      <td className="py-4 px-5 sm:px-6 whitespace-nowrap">
        <div
          onClick={(e) => onCopy?.(tx.txnId, 'TXN ID', e)}
          className="font-bold font-mono text-[13px] text-slate-900 dark:text-white hover:text-[#2E489E] dark:hover:text-blue-400 transition-colors cursor-pointer"
          title="Click to copy TXN ID"
        >
          {tx.txnId}
        </div>
        {tx.utr && (
          <div className="text-xs font-mono text-slate-400 dark:text-slate-500 mt-0.5">
            {tx.utr}
          </div>
        )}
      </td>

      {/* RAIL / PRODUCT */}
      <td className="py-4 px-5 sm:px-6 whitespace-nowrap">
        <span className="inline-flex items-center px-3 py-1 rounded-lg bg-slate-100/90 dark:bg-white/10 text-xs font-semibold text-slate-700 dark:text-slate-300">
          {tx.product}
        </span>
      </td>

      {/* AMOUNT (INR) */}
      <td className="py-4 px-5 sm:px-6 whitespace-nowrap text-right tabular-nums">
        <div
          className={`font-bold text-[15px] ${
            isCredit
              ? 'text-[#10B981] dark:text-emerald-400'
              : 'text-slate-900 dark:text-white'
          }`}
        >
          {tx.amount}
        </div>
        {tx.closingBal && (
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium tabular-nums mt-0.5">
            Bal: {tx.closingBal}
          </div>
        )}
      </td>

      {/* STATUS */}
      <td className="py-4 px-5 sm:px-6 whitespace-nowrap text-right">
        <div className="inline-flex items-center gap-2.5">
          {tx.status === 'Success' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#EAF8F1] text-[#10B981] dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/40">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Success
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FFF7E8] text-[#D97706] dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200/50 dark:border-amber-800/40">
              <span className="size-1.5 rounded-full bg-amber-500" />
              Pending
            </span>
          )}
          <svg
            className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-slate-500 dark:group-hover:text-slate-300 group-hover:translate-x-0.5 transition-all"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <path d="M9 18l6-6-6-6" />
          </svg>
        </div>
      </td>
    </tr>
  )
}
