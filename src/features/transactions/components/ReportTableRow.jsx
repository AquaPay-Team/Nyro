import React from 'react'
import ReportActionDropdown from './ReportActionDropdown'
import SlipThumbnail from './SlipThumbnail'

const STATUS_BADGE_CLASSES = {
  Success: 'bg-[#E6F7EF] text-[#057A55] border border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50',
  Pending: 'bg-[#FEF3C7] text-[#92400E] border border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/50',
  Refunded: 'bg-[#EEF2FF] text-[#243C88] border border-[#243C88]/20 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/50',
  Failed: 'bg-[#FEE2E2] text-[#B91C1C] border border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/50',
}
const STATUS_ACCENT_COLORS = {
  Success: '#6EE7B7',
  Pending: '#FCD34D',
  Refunded: '#93C5FD',
  Failed: '#FCA5A5',
}

export default function ReportTableRow({
  tx,
  isSelected = false,
  onToggleSelect,
  isAllReport = false,
  isUpiPayoutReport = false,
  isBbpsReport = false,
  isCcReport = false,
  isAddReport = false,
  isRupayReport = false,
  onCopy,
  onCheckStatus,
  onOpenInvoice,
  onPreviewSlip,
}) {
  const idNumber = tx.idNumber || (tx.id ? String(tx.id).replace(/\D/g, '') : '—')
  const date = tx.date || (tx.timestamp ? tx.timestamp.split(' ')[0] : '—')
  const time = tx.time || (tx.timestamp ? tx.timestamp.split(' ')[1] : '')
  const userName = tx.userName || tx.name || 'Merchant'
  const phone =
    ((isAllReport || isCcReport) && tx.merchantPhone) || tx.phone || '—'
  const role = tx.role || 'Retailer'
  const walletType = tx.walletType || 'main wallet'
  const charge = tx.charge ?? '0.00'
  const opening = tx.opening ?? '0.00'
  const closing = tx.closing ?? (tx.closingBal ? tx.closingBal.replace(/[^\d.]/g, '') : '0.00')
  const credited = tx.credited ?? closing
  const status = tx.status || 'Success'
  const statusClass = STATUS_BADGE_CLASSES[status] || STATUS_BADGE_CLASSES.Failed
  const statusAccentColor = STATUS_ACCENT_COLORS[status] || STATUS_ACCENT_COLORS.Failed

  if (isRupayReport) {
    const displayAmount =
      typeof tx.amount === 'string' && tx.amount.startsWith('+') ? tx.amount.slice(1) : tx.amount
    const userId = tx.userId ?? tx.user_id ?? ''
    const requestByLabel =
      userId && !String(userName).includes(`(${userId})`)
        ? `${userName} (${userId})`
        : userName

    return (
      <tr className="group transition-all duration-200 shadow-[0_2px_6px_rgba(15,30,61,0.04)] hover:shadow-[0_8px_20px_rgba(36,60,136,0.10)] bg-surface hover:bg-[#F9FBFF] dark:hover:bg-white/[0.04]">
        {/* 1. ID (Date Time) */}
        <td className="py-4 px-4 align-middle whitespace-nowrap text-xs font-medium text-inkPrimary rounded-l-xl border-y border-l border-borderSubtle tabular-nums">
          {date} {time}
        </td>

        {/* 2. Request By */}
        <td className="py-4 px-4 align-middle border-y border-borderSubtle">
          <div className="font-semibold text-inkPrimary text-xs">{requestByLabel}</div>
          {phone && phone !== '—' && (
            <div className="text-inkMuted text-[11px] mt-0.5 tabular-nums">{phone}</div>
          )}
        </td>

        {/* 3. API Ref */}
        <td className="py-4 px-4 align-middle border-y border-borderSubtle">
          <div className="text-[11.5px] leading-snug space-y-0.5 text-inkPrimary">
            <div>
              <span className="text-inkSecondary">Amount: </span>
              <strong className="font-bold tabular-nums">₹ {displayAmount}</strong>
            </div>
            <div>
              <span className="text-inkSecondary">UTR: </span>
              <span className="tabular-nums">{tx.utr || 'NA'}</span>
            </div>
            <div>
              <span className="text-inkSecondary">TXN ID: </span>
              <span className="font-mono text-[11px]">{tx.txnId}</span>
            </div>
            <div>
              <span className="text-inkSecondary">Ref ID: </span>
              <span className="font-mono text-[11px]">{tx.refId || tx.txnId}</span>
            </div>
          </div>
        </td>

        {/* 4. Slip */}
        <td className="py-4 px-4 align-middle border-y border-borderSubtle">
          <SlipThumbnail
            slipType={tx.slipType || 'none'}
            slipLabel={tx.slipLabel || ''}
            slipUrl={tx.slipUrl || ''}
            onPreview={() => onPreviewSlip?.(tx)}
          />
        </td>

        {/* 5. Status */}
        <td className="py-4 px-4 align-middle rounded-r-xl border-y border-r border-borderSubtle">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusClass}`}>
            {status}
          </span>
        </td>
      </tr>
    )
  }

  const useBbpsFormat = isBbpsReport || tx.txnDetails?.type === 'bbps' || tx.reportCategory === 'bbps'
  const useCcFormat = !useBbpsFormat && (isCcReport || tx.txnDetails?.type === 'cc-biller' || tx.reportCategory === 'cc')
  const useAddFormat =
    !useBbpsFormat &&
    !useCcFormat &&
    !isAllReport &&
    (isAddReport || tx.txnDetails?.type === 'add-money' || tx.reportCategory === 'add')

  // Format Transaction Details column
  const renderTxnDetails = () => {
    const activeDetails =
      (isAllReport || isUpiPayoutReport) && tx.allTxnDetails
        ? tx.allTxnDetails
        : tx.txnDetails
    if (useBbpsFormat) {
      const detailsObj = typeof tx.txnDetails === 'object' && tx.txnDetails !== null ? tx.txnDetails : {}
      const billerNumber =
        detailsObj.billerNumber ||
        (detailsObj.mob ? detailsObj.mob.replace(/^(Consumer|Vehicle)\s*#?/i, '') : '') ||
        detailsObj.name ||
        'NA'
      const mobile =
        detailsObj.mobile ||
        (tx.phone && tx.phone !== '—' ? tx.phone : '') ||
        'NA'
      const provider =
        detailsObj.provider ||
        tx.operatorName ||
        'NA'
      return (
        <div className="text-[11.5px] leading-snug space-y-0.5 text-inkPrimary">
          <div>Biller Number: {billerNumber}</div>
          <div>Mobile : {mobile}</div>
          <div>Provider : {provider}</div>
        </div>
      )
    }

    if (useCcFormat) {
      const detailsObj = typeof tx.txnDetails === 'object' && tx.txnDetails !== null ? tx.txnDetails : {}
      const billerNo = detailsObj.billerNo || detailsObj.billerNumber || detailsObj.ccNo || detailsObj.name || 'NA'
      const mobile = detailsObj.mobile || detailsObj.mob || tx.phone || 'NA'
      const provider = detailsObj.provider || 'NA'
      return (
        <div className="text-[11.5px] leading-snug space-y-0.5 text-inkPrimary">
          <div>Biller No: {billerNo}</div>
          <div>Mobile: {mobile}</div>
          <div>Provider: {provider}</div>
        </div>
      )
    }

    if (useAddFormat) {
      const detailsObj = typeof tx.txnDetails === 'object' && tx.txnDetails !== null ? tx.txnDetails : {}
      const name = detailsObj.name || userName.replace(/\s*\(\d+\)/, '')
      const mob = detailsObj.mob || phone
      const mode = detailsObj.mode ?? ''
      const ccNo = detailsObj.ccNo ?? ''
      return (
        <div className="text-[11.5px] leading-snug space-y-0.5 text-inkPrimary">
          <div>Name: {name}</div>
          <div>
            Mob: {mob} | Mode : {mode}
          </div>
          <div>CC No : {ccNo}</div>
        </div>
      )
    }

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

    if (!activeDetails) return <span className="text-inkMuted text-xs">—</span>

    if (typeof activeDetails === 'string') {
      return <div className="font-semibold text-inkPrimary text-xs">{activeDetails}</div>
    }

    if (activeDetails.type === 'upipayout') {
      return (
        <div className="text-xs space-y-0.5">
          <div className="font-semibold text-inkPrimary">Name: {activeDetails.name}</div>
          <div className="text-inkSecondary text-[11px]">VPA: {activeDetails.vpa}</div>
        </div>
      )
    }

    if (activeDetails.type === 'pos') {
      return (
        <div className="text-xs space-y-0.5">
          <div className="font-semibold text-inkPrimary">Name: {activeDetails.name}</div>
          <div className="text-inkSecondary text-[11px]">Mobile: {activeDetails.mobile}</div>
          <div className="text-inkMuted text-[11px]">Card 4 Digit: {activeDetails.cardLast4}</div>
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

    if (tx.txnDetails.type === 'rupay') {
      return (
        <div className="text-xs space-y-0.5">
          <div className="font-semibold text-inkPrimary">Name: {tx.txnDetails.name}</div>
          <div className="text-inkSecondary text-[11px]">
            Mob: {tx.txnDetails.mobile} | Mode: RUPAY UPI
          </div>
          {tx.txnDetails.qrVendor && (
            <div className="text-inkMuted text-[11px]">QR Vendor: {tx.txnDetails.qrVendor}</div>
          )}
        </div>
      )
    }

    return <div className="font-semibold text-inkPrimary text-xs">{String(tx.txnDetails)}</div>
  }

  return (
    <tr
      className={`group transition-all duration-200 shadow-[0_2px_6px_rgba(15,30,61,0.04)] hover:shadow-[0_8px_20px_rgba(36,60,136,0.10)] ${isSelected
          ? 'bg-[#F4F7FF] dark:bg-[#132447] ring-1 ring-[#243C88]/30'
          : 'bg-surface hover:bg-[#F9FBFF] dark:hover:bg-white/[0.04]'
        }`}
    >
      {/* 0. Checkbox */}
      <td
        className="py-4 pl-5 pr-2 align-top rounded-l-xl border-y border-l border-borderSubtle"
      >
        <label className="inline-flex items-center cursor-pointer mt-0.5">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={onToggleSelect}
            aria-label={`Select transaction ${tx.txnId || idNumber}`}
            className="sr-only peer"
          />
          <span
            className={`w-[17px] h-[17px] rounded-[5px] border flex items-center justify-center transition-all duration-150 ${
              isSelected
                ? 'bg-[#243C88] border-[#243C88] text-white shadow-[0_1px_4px_rgba(36,60,136,0.35)]'
                : 'bg-surface border-slate-300 dark:border-slate-600 hover:border-[#243C88]/60'
            }`}
          >
            {isSelected && (
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            )}
          </span>
        </label>
      </td>

      {/* 1. Date */}
      <td className="py-4 px-3 align-top border-y border-borderSubtle">
        <div className="font-bold text-inkPrimary text-[12.5px] tabular-nums">{idNumber}</div>
        <div className="text-inkSecondary text-[11px] leading-tight mt-0.5 tabular-nums">{date}</div>
        <div className="text-inkMuted text-[11px] leading-tight tabular-nums">{time}</div>
      </td>

      {/* 2. User Details */}
      <td className="py-4 px-3 align-top border-y border-borderSubtle">
        <div className="font-semibold text-inkPrimary text-[12.5px]">{userName}</div>
        <div className="text-inkMuted text-[11px] mt-0.5 tabular-nums">{phone}</div>
        <span className="inline-block mt-1.5 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#EEF2FF] text-[#243C88] dark:bg-blue-950/50 dark:text-blue-300 border border-[#243C88]/15">
          {role}
        </span>
      </td>

      {/* 3. Transaction Details */}
      <td className="py-4 px-3 align-top max-w-[240px] border-y border-borderSubtle">
        {renderTxnDetails()}
      </td>

      {/* 4. Reference Details */}
      <td className="py-4 px-3 align-top border-y border-borderSubtle">
        <div className="text-xs text-inkPrimary flex items-center gap-1">
          <span className="font-semibold text-inkPrimary">{useAddFormat ? 'TXN ID:' : 'TXN ID:'}</span>
          <span className="font-mono font-semibold text-[11.5px] text-inkPrimary">{tx.txnId}</span>
          <button
            type="button"
            onClick={() => onCopy?.(tx.txnId, 'Transaction ID')}
            className="text-inkMuted hover:text-[#243C88] cursor-pointer p-0.5 inline-flex transition-colors"
            title="Copy Txn ID"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          </button>
        </div>
        <div className="text-[11px] text-inkMuted font-mono mt-0.5">
          {useAddFormat ? `UTR : ${tx.utr && tx.utr !== 'NA' ? tx.utr : ''}` : `UTR: ${tx.utr || 'NA'}`}
        </div>
        {!useBbpsFormat && !isUpiPayoutReport && (
          <>
            <div className="text-[11px] text-inkSecondary mt-0.5">
              Product: {useCcFormat ? 'CREDIT-CARD' : (tx.product || 'SETTLEMENTTRANSFER')}
            </div>
            {!useCcFormat && !useAddFormat && (
              <span className="inline-block mt-1.5 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/70">
                {walletType}
              </span>
            )}
          </>
        )}
      </td>

      {/* 5. Amount */}
      <td className="py-4 px-3 align-top text-xs space-y-0.5 border-y border-borderSubtle tabular-nums">
        <div>
          <span className="font-semibold text-inkPrimary">Amount: </span>
          <strong className="font-bold text-inkPrimary">
            {typeof tx.amount === 'string' && tx.amount.startsWith('+') ? tx.amount.slice(1) : tx.amount}
          </strong>
        </div>
        {useAddFormat ? (
          <>
            <div className="text-inkMuted text-[11px]">Charge : {charge}</div>
            <div className="text-inkMuted text-[11px]">
              Credited :{credited === '0' || credited === '0.00' ? '0' : ` ${credited}`}
            </div>
          </>
        ) : (
          <>
            <div className="text-inkMuted text-[11px]">Charge: {charge}</div>
            <div className="text-inkMuted text-[11px]">Opening: {opening}</div>
            <div className="text-inkMuted text-[11px]">Closing: {closing}</div>
          </>
        )}
      </td>

      {/* 6. Action */}
      <td className="py-4 pl-3 pr-4 align-top rounded-r-xl border-y border-r border-borderSubtle">
        <div className="flex flex-col items-start gap-2">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusClass}`}>
            <span>{status}</span>
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenInvoice?.(tx)}
              title="Download / View Invoice"
              aria-label="View invoice"
              className="w-7 h-7 rounded-lg border border-borderDefault bg-surface hover:bg-[#EEF2FF] hover:border-[#243C88]/40 text-inkSecondary hover:text-[#243C88] inline-flex items-center justify-center transition-all duration-150 hover:shadow-xs active:scale-95 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </button>
            <ReportActionDropdown
              tx={tx}
              onCheckStatus={onCheckStatus}
              onOpenInvoice={onOpenInvoice}
            />
          </div>
        </div>
      </td>
    </tr>
  )
}
