import React from 'react'
import ReportActionDropdown from './ReportActionDropdown'

export default function ReportTableRow({
  tx,
  onCopy,
  onCheckStatus,
  onOpenInvoice,
}) {
  const idNumber = tx.idNumber || (tx.id ? String(tx.id).replace(/\D/g, '') : '378726')
  const date = tx.date || (tx.timestamp ? tx.timestamp.split(' ')[0] : '29/11/26')
  const time = tx.time || (tx.timestamp ? tx.timestamp.split(' ')[1] : '22:46')
  const userName = tx.userName || `${tx.name || 'Chirag Bambhaniya'} (132)`
  const phone = tx.phone || '9104202120'
  const role = tx.role || 'Retailer'
  const walletType = tx.walletType || 'main wallet'
  const charge = tx.charge ?? '0'
  const opening = tx.opening ?? '361.05'
  const closing = tx.closing ?? (tx.closingBal ? tx.closingBal.replace(/[^\d.]/g, '') : '466.28')
  const status = tx.status || 'Success'

  // Format Transaction Details column
  const renderTxnDetails = () => {
    if (!tx.txnDetails || typeof tx.txnDetails === 'string') {
      const text = tx.txnDetails || tx.product || 'SETTLEMENTTRANSFER'
      return <div className="font-semibold text-inkPrimary text-xs">{text}</div>
    }

    if (tx.txnDetails.type === 'card') {
      return (
        <div className="text-xs space-y-0.5">
          <div className="font-semibold text-inkPrimary">Name: {tx.txnDetails.name}</div>
          <div className="text-inkSecondary text-[11px]">
            Mob: {tx.txnDetails.mob} {tx.txnDetails.mode ? `| Mode: ${tx.txnDetails.mode}` : ''}
          </div>
          {tx.txnDetails.ccNo && (
            <div className="text-inkMuted text-[11px]">CC No: {tx.txnDetails.ccNo}</div>
          )}
        </div>
      )
    }

    if (tx.txnDetails.type === 'bank') {
      return (
        <div className="text-xs space-y-0.5">
          <div className="font-semibold text-inkPrimary">Name: {tx.txnDetails.name}</div>
          <div className="text-inkSecondary text-[11px]">Bank: {tx.txnDetails.bank}</div>
          <div className="text-inkMuted text-[11px]">A/C No: {tx.txnDetails.acNo}</div>
          <div className="text-inkMuted text-[11px]">IFSC: {tx.txnDetails.ifsc}</div>
        </div>
      )
    }

    if (tx.txnDetails.type === 'dmt') {
      return (
        <div className="text-xs space-y-0.5">
          <div className="font-semibold text-inkPrimary">Name: {tx.txnDetails.name}</div>
          <div className="text-inkSecondary text-[11px]">{tx.txnDetails.desc}</div>
        </div>
      )
    }

    return <div className="font-semibold text-inkPrimary text-xs">{String(tx.txnDetails)}</div>
  }

  return (
    <tr className="hover:bg-subtle/50 transition-colors border-b border-borderSubtle">
      {/* 1. Date */}
      <td className="py-3 px-4 align-top">
        <div className="font-bold text-inkPrimary text-xs">{idNumber}</div>
        <div className="text-inkSecondary text-[11px] leading-tight">{date}</div>
        <div className="text-inkMuted text-[11px] leading-tight">{time}</div>
      </td>

      {/* 2. User Details */}
      <td className="py-3 px-4 align-top">
        <div className="font-semibold text-inkPrimary text-xs">{userName}</div>
        <div className="text-inkMuted text-[11px]">{phone}</div>
        <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#F3E8FF] text-[#7E22CE] dark:bg-purple-950/40 dark:text-purple-300 border border-purple-200/60">
          {role}
        </span>
      </td>

      {/* 3. Transaction Details */}
      <td className="py-3 px-4 align-top max-w-[200px]">
        {renderTxnDetails()}
      </td>

      {/* 4. Reference Details */}
      <td className="py-3 px-4 align-top">
        <div className="text-xs text-inkPrimary flex items-center gap-1">
          <span className="text-inkMuted font-medium">TXN ID:</span>
          <span className="font-mono font-medium text-[11px]">{tx.txnId}</span>
          <button
            type="button"
            onClick={() => onCopy?.(tx.txnId, 'Transaction ID')}
            className="text-inkMuted hover:text-brand cursor-pointer p-0.5 inline-flex"
            title="Copy Txn ID"
          >
            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          </button>
        </div>
        <div className="text-[11px] text-inkMuted font-mono">
          UTR: {tx.utr || 'NA'}
        </div>
        <div className="text-[11px] text-inkSecondary">
          Product: {tx.product || 'SETTLEMENTTRANSFER'}
        </div>
        <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/60">
          {walletType}
        </span>
      </td>

      {/* 5. Amount */}
      <td className="py-3 px-4 align-top text-xs space-y-0.5">
        <div>
          <span className="text-inkMuted">Amount: </span>
          <strong className="font-semibold text-inkPrimary tabular-nums">
            {typeof tx.amount === 'string' && tx.amount.startsWith('+') ? tx.amount.slice(1) : tx.amount}
          </strong>
        </div>
        <div className="text-inkMuted text-[11px]">Charge: {charge}</div>
        <div className="text-inkMuted text-[11px]">Opening: {opening}</div>
        <div className="text-inkMuted text-[11px]">Closing: {closing}</div>
      </td>

      {/* 6. Action */}
      <td className="py-3 px-4 align-top">
        <div className="flex flex-col items-start gap-2">
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
              status === 'Success'
                ? 'bg-[#D1FAE5] text-[#065F46] dark:bg-emerald-950/40 dark:text-emerald-300'
                : status === 'Pending'
                ? 'bg-[#FEF3C7] text-[#92400E] dark:bg-amber-950/40 dark:text-amber-300'
                : 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
            }`}
          >
            {status}
          </span>
          <ReportActionDropdown
            tx={tx}
            onCheckStatus={onCheckStatus}
            onOpenInvoice={onOpenInvoice}
          />
        </div>
      </td>
    </tr>
  )
}
