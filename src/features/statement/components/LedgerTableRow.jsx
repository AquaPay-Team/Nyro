import React from 'react'

const STATUS_BADGE_CLASSES = {
  Success: 'bg-[#E6F7EF] text-[#057A55] dark:bg-emerald-950/40 dark:text-emerald-300',
  Pending: 'bg-[#FEF3C7] text-[#92400E] dark:bg-amber-950/40 dark:text-amber-300',
  Refunded: 'bg-[#EEF2FF] text-[#243C88] dark:bg-blue-950/40 dark:text-blue-300',
  Failed: 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-rose-950/40 dark:text-rose-300',
}

const STATUS_DOT_CLASSES = {
  Success: 'bg-[#10B981]',
  Pending: 'bg-[#F59E0B]',
  Refunded: 'bg-[#243C88]',
  Failed: 'bg-[#EF4444]',
}

const STATUS_ACCENT_CLASSES = {
  Success: 'border-l-[3px] border-l-[#10B981]',
  Pending: 'border-l-[3px] border-l-[#F59E0B]',
  Refunded: 'border-l-[3px] border-l-[#243C88]',
  Failed: 'border-l-[3px] border-l-[#EF4444]',
}

export default function LedgerTableRow({
  row,
  isSelected = false,
  onToggleSelect,
  onCopy,
  isSettlement = false,
}) {
  const status = row.status || 'Pending'
  const statusClass = STATUS_BADGE_CLASSES[status] || STATUS_BADGE_CLASSES.Failed
  const statusDotClass = STATUS_DOT_CLASSES[status] || STATUS_DOT_CLASSES.Failed
  const statusAccentClass = STATUS_ACCENT_CLASSES[status] || STATUS_ACCENT_CLASSES.Failed

  return (
    <tr
      className={`bg-surface hover:bg-[#F8FAFF] dark:hover:bg-white/[0.03] transition-colors shadow-[0_1px_3px_rgba(15,30,61,0.04)] ${
        isSelected ? 'ring-1 ring-[#243C88]/30' : ''
      }`}
    >
      {/* Checkbox + left status accent bar */}
      <td className={`py-4 pl-4 pr-2 align-top rounded-l-xl border-y border-l border-borderSubtle ${statusAccentClass}`}>
        <input
          type="checkbox"
          checked={isSelected}
          onChange={onToggleSelect}
          aria-label={`Select entry ${row.txnId || row.id}`}
          className="w-4 h-4 mt-0.5 rounded border-slate-300 accent-[#243C88] cursor-pointer"
        />
      </td>

      {/* Date Column */}
      <td className="py-4 px-3 align-top text-inkSecondary whitespace-nowrap text-[12px] border-y border-borderSubtle">
        <div className="font-semibold text-inkPrimary tabular-nums">{row.date}</div>
        <div className="text-inkMuted text-[11px] mt-0.5 tabular-nums">{row.time}</div>
        {row.processNote && (
          <div className="mt-1.5">
            <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#E6F7EF] text-[#057A55] dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/60 whitespace-nowrap">
              {row.processNote}
            </span>
          </div>
        )}
      </td>

      {/* Description Column */}
      <td className="py-4 px-3 align-top space-y-1 text-[12px] border-y border-borderSubtle">
        <div className="font-semibold text-inkPrimary">
          {row.name} <span className="text-inkMuted font-normal">|</span> Mob: {row.mob}
        </div>

        <div className="text-inkSecondary flex items-center gap-1.5 flex-wrap">
          <span>
            <strong className="font-semibold text-[#243C88] dark:text-blue-300">{row.type}</strong>{' '}
            <span className="text-inkMuted">|</span> TXN ID:{' '}
            <span className="font-mono text-inkPrimary">{row.txnId}</span>
          </span>
          <button
            type="button"
            onClick={() => onCopy?.(row.txnId, 'TXN ID')}
            className="text-inkMuted hover:text-[#243C88] cursor-pointer p-0.5 inline-flex transition-colors"
            title="Copy Transaction ID"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          </button>
        </div>

        <div className="text-inkSecondary tabular-nums">
          Amount: <strong className="text-inkPrimary">{row.amount}</strong>{' '}
          <span className="text-inkMuted">|</span> Charge: {row.charge}
        </div>

        <div className="text-inkSecondary">
          Description: {row.description}
        </div>

        {!isSettlement && row.remark && (
          <div className="text-inkMuted text-[11px]">
            remark: {row.remark}
          </div>
        )}
      </td>

      {/* Status Column */}
      <td className="py-4 px-3 align-top text-center border-y border-borderSubtle">
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusClass}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${statusDotClass}`} />
          <span>{status}</span>
        </span>
      </td>

      {/* Opening Balance */}
      <td className="py-4 px-3 align-top text-center font-medium text-inkPrimary tabular-nums text-[12px] border-y border-borderSubtle">
        {row.opening}
      </td>

      {/* Credit Column */}
      <td className="py-4 px-3 align-top text-center tabular-nums text-[12px] border-y border-borderSubtle">
        {row.credit !== '0' ? (
          <span className="font-bold text-[#057A55] dark:text-emerald-400">
            {row.credit}
          </span>
        ) : (
          <span className="text-[#057A55]/70 dark:text-emerald-400/70 font-medium">
            0
          </span>
        )}
      </td>

      {/* Debit Column */}
      <td className="py-4 px-3 align-top text-center tabular-nums text-[12px] border-y border-borderSubtle">
        {row.debit !== '0' ? (
          <span className="font-bold text-[#B91C1C] dark:text-rose-400">{row.debit}</span>
        ) : (
          <span className="text-[#B91C1C]/70 dark:text-rose-400/70 font-medium">0</span>
        )}
      </td>

      {/* Closing Balance */}
      <td className="py-4 pl-3 pr-4 align-top text-center font-bold text-inkPrimary tabular-nums text-[12px] rounded-r-xl border-y border-r border-borderSubtle">
        {row.closing}
      </td>
    </tr>
  )
}
