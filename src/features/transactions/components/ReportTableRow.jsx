import React from 'react'
import ReportActionDropdown from './ReportActionDropdown'
import SlipThumbnail from './SlipThumbnail'

const STATUS_BADGE_CLASSES = {
  Success: 'bg-[#D1FAE5] text-[#065F46] dark:bg-emerald-950/40 dark:text-emerald-300',
  Pending: 'bg-[#FEF3C7] text-[#92400E] dark:bg-amber-950/40 dark:text-amber-300',
  Refunded: 'bg-[#F3E8FF] text-[#7E22CE] dark:bg-purple-950/40 dark:text-purple-300',
  Failed: 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
}

export default function ReportTableRow({
  tx,
  isBbpsReport = false,
  isCcReport = false,
  isAddReport = false,
  isRupayReport = false,
  onCopy,
  onCheckStatus,
  onOpenInvoice,
  onPreviewSlip,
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
  const credited = tx.credited ?? closing
  const status = tx.status || 'Success'
  const statusClass = STATUS_BADGE_CLASSES[status] || STATUS_BADGE_CLASSES.Failed

  if (isRupayReport) {
    const detailsObj = typeof tx.txnDetails === 'object' && tx.txnDetails !== null ? tx.txnDetails : {}
    const upiName = detailsObj.name || userName.replace(/\s*\(\d+\)/, '')
    const upiMobile = detailsObj.mobile || detailsObj.mob || phone
    const qrVendor = detailsObj.qrVendor ?? ''
    const displayAmount =
      typeof tx.amount === 'string' && tx.amount.startsWith('+') ? tx.amount.slice(1) : tx.amount

    return (
      <tr className="hover:bg-subtle/50 transition-colors border-b border-borderSubtle">
        {/* 1. ID (Date Time) */}
        <td className="py-3.5 px-4 align-middle whitespace-nowrap text-xs text-inkPrimary">
          {date} {time}
        </td>

        {/* 2. Request By */}
        <td className="py-3.5 px-4 align-middle">
          <div className="font-medium text-inkPrimary text-xs">{userName}</div>
          <div className="text-inkSecondary text-[11px] mt-0.5">{phone}</div>
        </td>

        {/* 3. UPI Details */}
        <td className="py-3.5 px-4 align-middle">
          <div className="text-[11.5px] leading-snug space-y-0.5 text-inkPrimary">
            <div>Name : {upiName}</div>
            <div>Mobile : {upiMobile}</div>
            <div>QR Vendor : {qrVendor}</div>
          </div>
        </td>

        {/* 4. API Ref */}
        <td className="py-3.5 px-4 align-middle">
          <div className="text-[11.5px] leading-snug space-y-0.5 text-inkPrimary">
            <div>Amount : ₹ {displayAmount}</div>
            <div>UTR: {tx.utr || 'NA'}</div>
            <div>TXN ID: {tx.txnId}</div>
            <div>Ref ID: {tx.refId || tx.txnId}</div>
          </div>
        </td>

        {/* 5. Slip */}
        <td className="py-3.5 px-4 align-middle">
          <SlipThumbnail
            slipType={tx.slipType || 'none'}
            slipLabel={tx.slipLabel || ''}
            onPreview={() => onPreviewSlip?.(tx)}
          />
        </td>

        {/* 6. Status */}
        <td className="py-3.5 px-4 align-middle">
          <span className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold ${statusClass}`}>
            {status}
          </span>
        </td>
      </tr>
    )
  }

  const useBbpsFormat = isBbpsReport || tx.txnDetails?.type === 'bbps' || tx.reportCategory === 'bbps'
  const useCcFormat = !useBbpsFormat && (isCcReport || tx.txnDetails?.type === 'cc-biller' || tx.reportCategory === 'cc')
  const useAddFormat = !useBbpsFormat && !useCcFormat && (isAddReport || tx.txnDetails?.type === 'add-money' || tx.reportCategory === 'add')

  // Format Transaction Details column
  const renderTxnDetails = () => {
    if (useBbpsFormat) {
      const detailsObj = typeof tx.txnDetails === 'object' && tx.txnDetails !== null ? tx.txnDetails : {}
      const billerNumber = detailsObj.billerNumber || (detailsObj.mob ? detailsObj.mob.replace(/^(Consumer|Vehicle)\s*#?/i, '') : 'NA')
      const mobile = detailsObj.mobile || 'NA'
      const provider = detailsObj.provider || detailsObj.name || tx.operatorName || 'NA'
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
      const billerNo = detailsObj.billerNo || detailsObj.billerNumber || detailsObj.ccNo || 'NA'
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
      <td className="py-3 px-4 align-top max-w-[240px]">
        {renderTxnDetails()}
      </td>

      {/* 4. Reference Details */}
      <td className="py-3 px-4 align-top">
        <div className="text-xs text-inkPrimary flex items-center gap-1">
          <span className="text-inkMuted font-medium">{useAddFormat ? 'TXN ID :' : 'TXN ID:'}</span>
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
          {useAddFormat ? `UTR : ${tx.utr && tx.utr !== 'NA' ? tx.utr : ''}` : `UTR: ${tx.utr || 'NA'}`}
        </div>
        {!useBbpsFormat && (
          <>
            <div className="text-[11px] text-inkSecondary">
              {useAddFormat ? 'Product : ' : 'Product: '}
              {useCcFormat ? 'CREDIT-CARD' : (tx.product || 'SETTLEMENTTRANSFER')}
            </div>
            {!useCcFormat && !useAddFormat && (
              <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/60">
                {walletType}
              </span>
            )}
          </>
        )}
      </td>

      {/* 5. Amount */}
      <td className="py-3 px-4 align-top text-xs space-y-0.5">
        <div>
          <span className="text-inkMuted">Amount: </span>
          <strong className="font-semibold text-inkPrimary tabular-nums">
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
      <td className="py-3 px-4 align-top">
        <div className="flex flex-col items-start gap-2">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusClass}`}>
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
