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

function getStatusMeta(status) {
  const s = String(status || '').trim().toLowerCase()
  if (s === 'success') {
    return {
      accentColor: '#34D399',
      dotClass: 'bg-emerald-500',
      textClass: 'text-emerald-700 dark:text-emerald-300',
    }
  }
  if (s === 'failed' || s === 'failure' || s === 'rejected') {
    return {
      accentColor: '#F87171',
      dotClass: 'bg-rose-500',
      textClass: 'text-rose-700 dark:text-rose-300',
    }
  }
  if (s === 'refunded' || s === 'refund' || s === 'reversed') {
    return {
      accentColor: '#60A5FA',
      dotClass: 'bg-blue-500',
      textClass: 'text-blue-700 dark:text-blue-300',
    }
  }
  return {
    accentColor: '#FBBF24',
    dotClass: 'bg-amber-500',
    textClass: 'text-amber-700 dark:text-amber-300',
  }
}

export default function TransactionTableRow({ tx, onSelect, onCopy }) {
  const safeTx = tx || {}
  const displayName = safeTx.userName || safeTx.name || '—'
  const displayTxnId = safeTx.txnId || '—'
  const displayProduct = safeTx.product || '—'
  const displayTimestamp = safeTx.timestamp || [safeTx.date, safeTx.time].filter(Boolean).join(' ') || '—'
  const { isCredit, label: amountLabel } = formatRecentAmount(safeTx)
  const statusLabel = safeTx.status || 'Pending'
  const statusMeta = getStatusMeta(statusLabel)

  return (
    <tr
      onClick={() => onSelect?.(safeTx)}
      className="bg-surface hover:bg-brandTint/35 transition-colors cursor-pointer group shadow-2xs"
    >
      {/* Name */}
      <td
        className="py-3.5 pl-5 pr-4 whitespace-nowrap rounded-l-xl border-y border-l border-borderSubtle"
      >
        <div className="font-semibold text-inkPrimary text-[13.5px] group-hover:text-brand transition-colors">
          {displayName}
        </div>
        <div className="text-[11.5px] text-inkMuted mt-0.5 tabular-nums">
          {displayTimestamp}
        </div>
      </td>

      {/* TXN ID */}
      <td className="py-3.5 px-4 whitespace-nowrap border-y border-borderSubtle">
        <div
          onClick={(e) => safeTx.txnId && onCopy?.(safeTx.txnId, 'TXN ID', e)}
          className="font-medium font-mono text-[12.5px] text-inkSecondary hover:text-brand transition-colors cursor-pointer"
          title={safeTx.txnId ? 'Click to copy TXN ID' : undefined}
        >
          {displayTxnId}
        </div>
      </td>

      {/* Product */}
      <td className="py-3.5 px-4 whitespace-nowrap border-y border-borderSubtle">
        <span className="text-[13px] font-semibold text-inkPrimary">
          {displayProduct}
        </span>
      </td>

      {/* Amount */}
      <td className="py-3.5 px-4 whitespace-nowrap tabular-nums border-y border-borderSubtle">
        <span
          className={`font-semibold text-[13px] ${
            isCredit
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-rose-600 dark:text-rose-400'
          }`}
        >
          {amountLabel}
        </span>
      </td>

      {/* Status (dot + colored text, no pill) */}
      <td className="py-3.5 pl-4 pr-5 whitespace-nowrap rounded-r-xl border-y border-r border-borderSubtle">
        <span className={`inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${statusMeta.textClass}`}>
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusMeta.dotClass}`} />
          <span>{statusLabel}</span>
        </span>
      </td>
    </tr>
  )
}
