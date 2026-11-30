import React from 'react'

export default function LedgerTableRow({ row, onCopy }) {
  return (
    <tr className="hover:bg-subtle/40 transition-colors">
      {/* Date Column matching media_1796035791791_32addc2b.jpg */}
      <td className="py-4 px-4 align-top text-inkSecondary whitespace-nowrap text-[12px]">
        <div className="font-semibold text-inkPrimary">{row.date}</div>
        <div className="text-inkMuted text-[11px] mt-0.5">{row.time}</div>
        {row.processNote && (
          <div className="mt-1">
            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-[#E6F4EA] text-[#137333] dark:bg-emerald-950/40 dark:text-emerald-400 border border-[#CEEAD6] dark:border-emerald-800/40 whitespace-nowrap">
              {row.processNote}
            </span>
          </div>
        )}
      </td>

      {/* Rich Description Column matching media_1796035791791_32addc2b.jpg */}
      <td className="py-4 px-4 align-top space-y-1.5 text-[12px]">
        {/* Line 1: Name and Mobile */}
        <div className="font-bold text-inkPrimary uppercase">
          {row.name}{' '}
          <span className="font-normal text-inkMuted ml-1">
            | Mob: <span className="text-inkSecondary">{row.mob}</span>
          </span>
        </div>

        {/* Line 2: Badge + TXN ID + Copy Icon */}
        <div className="flex items-center gap-2 flex-wrap">
          {row.type === 'SETTLEMENTTRANSFER' ? (
            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold tracking-wider bg-[#0F1E3D] text-white">
              SETTLEMENTTRANSFER
            </span>
          ) : row.type === 'T360 Pay' ? (
            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              T360 Pay
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold tracking-wider bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/50">
              {row.type}
            </span>
          )}

          <span className="text-inkSecondary text-[11.5px] font-mono">
            TXN ID: <strong className="text-inkPrimary">{row.txnId}</strong>
          </span>

          <button
            type="button"
            onClick={() => onCopy?.(row.txnId, 'TXN ID')}
            className="text-inkMuted hover:text-brand cursor-pointer p-0.5"
            title="Copy Transaction ID"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          </button>
        </div>

        {/* Line 3: Amount | Charge | Description */}
        <div className="text-inkSecondary text-[11.5px] flex items-center gap-1.5 flex-wrap">
          <span>
            Amount: <strong className="text-inkPrimary">₹{row.amount}</strong>
          </span>
          <span className="text-inkMuted">|</span>
          <span>
            Charge: <strong className="text-inkPrimary">₹{row.charge}</strong>
          </span>
          <span className="text-inkMuted">|</span>
          <span>Description: {row.description}</span>
        </div>

        {/* Line 4: Remark (if distinct) */}
        {row.remark && row.remark !== row.description && (
          <div className="text-inkMuted text-[11px]">
            Remark: {row.remark}
          </div>
        )}
      </td>

      {/* Status Column matching media_1796035789083_2404e890.jpg */}
      <td className="py-4 px-4 align-top text-center">
        {row.status === 'Success' ? (
          <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-semibold bg-[#E6F4EA] text-[#137333] border border-[#CEEAD6] dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40">
            Success
          </span>
        ) : row.status === 'Pending' ? (
          <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-semibold bg-[#FEF7E0] text-[#B06000] border border-[#FEEFC3] dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40">
            Pending
          </span>
        ) : (
          <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-600 border border-red-200 dark:bg-red-950/40 dark:text-red-300">
            {row.status}
          </span>
        )}
      </td>

      {/* Opening Balance */}
      <td className="py-4 px-4 align-top text-center font-medium text-inkPrimary tabular-nums text-[12px]">
        {row.opening}
      </td>

      {/* Credit Column matching media_1796035791791_32addc2b.jpg */}
      <td className="py-4 px-4 align-top text-center tabular-nums text-[12px]">
        {row.credit !== '0' ? (
          <span className="font-bold text-[#00875A] dark:text-emerald-400">
            {row.credit}
          </span>
        ) : (
          <span className="text-red-500 font-medium">0</span>
        )}
      </td>

      {/* Debit Column matching media_1796035791791_32addc2b.jpg */}
      <td className="py-4 px-4 align-top text-center tabular-nums text-[12px]">
        {row.debit !== '0' ? (
          <span className="font-bold text-[#DE350B] dark:text-red-400">{row.debit}</span>
        ) : (
          <span className="text-red-500 font-medium">0</span>
        )}
      </td>

      {/* Closing Balance */}
      <td className="py-4 px-4 align-top text-center font-bold text-inkPrimary tabular-nums text-[12px]">
        {row.closing}
      </td>
    </tr>
  )
}
