import React from 'react'

function formatRecentAmount(tx) {
  const isCredit = tx.isCredit === true || String(tx.transType || '').toLowerCase() === 'credit' || String(tx.amount || '').startsWith('+')
  const rawAmount = parseFloat(String(tx.amount ?? '0').replace(/[^0-9.-]/g, ''))
  const rawCharge = parseFloat(String(tx.charge ?? '0').replace(/[^0-9.-]/g, ''))
  const amountVal = Number.isFinite(rawAmount) ? Math.abs(rawAmount) : 0
  const chargeVal = Number.isFinite(rawCharge) ? Math.abs(rawCharge) : 0

  if (isCredit) {
    return {
      isCredit: true,
      label: `+ ${amountVal.toFixed(2)}`,
    }
  }

  const totalVal = amountVal + chargeVal
  return {
    isCredit: false,
    label: `- ${totalVal.toFixed(2)}`,
  }
}

function getStatusPillClass(status) {
  const s = String(status || '').trim().toLowerCase()
  if (s === 'success') {
    return 'bg-[#E6F4EA] text-[#137333] dark:bg-emerald-950/40 dark:text-emerald-300'
  }
  if (s === 'failed' || s === 'failure' || s === 'rejected') {
    return 'bg-[#FCE8E6] text-[#C5221F] dark:bg-rose-950/40 dark:text-rose-300'
  }
  return 'bg-[#FEF3C7] text-[#92400E] dark:bg-amber-950/40 dark:text-amber-300'
}

export default function TransactionTableRow({ tx, onSelect, onCopy }) {
  const safeTx = tx || {}
  const displayName = safeTx.userName || safeTx.name || '—'
  const displayTxnId = safeTx.txnId || '—'
  const displayProduct = safeTx.product || '—'
  const displayTimestamp = safeTx.timestamp || [safeTx.date, safeTx.time].filter(Boolean).join(' ') || '—'
  const { isCredit, label: amountLabel } = formatRecentAmount(safeTx)
  const statusLabel = safeTx.status || 'Pending'
  const statusPillClass = getStatusPillClass(statusLabel)

  return (
    <tr
      onClick={() => onSelect?.(safeTx)}
      className="hover:bg-slate-50/80 dark:hover:bg-white/[0.03] transition-colors cursor-pointer group"
    >
      {/* Name */}
      <td className="py-3.5 px-5 sm:px-6 whitespace-nowrap">
        <div className="font-semibold text-slate-900 dark:text-white text-[13.5px] group-hover:text-[#243C88] dark:group-hover:text-blue-400 transition-colors">
          {displayName}
        </div>
        <div className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
          {displayTimestamp}
        </div>
      </td>

      {/* TXN ID */}
      <td className="py-3.5 px-4 sm:px-5 whitespace-nowrap">
        <div
          onClick={(e) => safeTx.txnId && onCopy?.(safeTx.txnId, 'TXN ID', e)}
          className="font-medium font-mono text-[12.5px] text-slate-700 dark:text-slate-200 hover:text-[#243C88] dark:hover:text-blue-400 transition-colors cursor-pointer"
          title={safeTx.txnId ? 'Click to copy TXN ID' : undefined}
        >
          {displayTxnId}
        </div>
      </td>

      {/* Product */}
      <td className="py-3.5 px-4 sm:px-5 whitespace-nowrap">
        <span className="text-[13px] font-semibold text-slate-900 dark:text-white">
          {displayProduct}
        </span>
      </td>

      {/* Amount */}
      <td className="py-3.5 px-4 sm:px-5 whitespace-nowrap tabular-nums">
        <span
          className={`font-semibold text-[13px] ${
            isCredit
              ? 'text-[#00875A] dark:text-emerald-400'
              : 'text-[#DE350B] dark:text-rose-400'
          }`}
        >
          {amountLabel}
        </span>
      </td>

      {/* Status */}
      <td className="py-3.5 px-5 sm:px-6 whitespace-nowrap">
        <span className={`inline-flex items-center px-3 py-1 rounded-md text-[11.5px] font-semibold ${statusPillClass}`}>
          {statusLabel}
        </span>
      </td>
    </tr>
  )
}
