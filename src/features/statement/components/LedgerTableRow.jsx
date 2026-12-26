import React from 'react'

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

export default function LedgerTableRow({
  row,
  isSelected = false,
  onToggleSelect,
  onCopy,
  isSettlement = false,
}) {
  const status = row.status || 'Pending'
  const statusClass = STATUS_BADGE_CLASSES[status] || STATUS_BADGE_CLASSES.Failed
  const statusAccentColor = STATUS_ACCENT_COLORS[status] || STATUS_ACCENT_COLORS.Failed

  return (
    <tr
      className={`group transition-all duration-200 shadow-[0_2px_6px_rgba(15,30,61,0.04)] hover:shadow-[0_8px_20px_rgba(36,60,136,0.10)] ${isSelected
          ? 'bg-[#F4F7FF] dark:bg-[#132447] ring-1 ring-[#243C88]/30'
          : 'bg-surface hover:bg-[#F9FBFF] dark:hover:bg-white/[0.04]'
        }`}
    >
      {/* Checkbox + curved left status accent bar */}
      <td
        style={{ boxShadow: `inset 4px 0 0 0 ${statusAccentColor}` }}
        className="py-4 pl-5 pr-2 align-top rounded-l-xl border-y border-l border-borderSubtle"
      >
        <label className="inline-flex items-center cursor-pointer mt-0.5">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={onToggleSelect}
            aria-label={`Select entry ${row.txnId || row.id}`}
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
