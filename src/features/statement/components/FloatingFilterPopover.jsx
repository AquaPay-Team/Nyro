import React from 'react'
import { STATUS_OPTIONS, SETTLEMENT_TRANSACTION_TYPES } from '../constants'

export default function FloatingFilterPopover({
  isOpen,
  onClose,
  statusFilter,
  onStatusChange,
  txnIdFilter,
  onTxnIdChange,
  fromDate,
  onFromDateChange,
  toDate,
  onToDateChange,
  isSettlement = false,
  txnTypeFilter,
  onTxnTypeChange,
  entryFlow,
  onEntryFlowChange,
  onReset,
  onApply,
}) {
  if (!isOpen) return null

  return (
    <div className="absolute right-0 top-10 sm:top-10.5 z-40 w-[320px] sm:w-[360px] bg-surface rounded-2xl border border-borderDefault shadow-2xl p-4 sm:p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150">
      {/* Floating Header: Orange dot + Filters + Close */}
      <div className="flex items-center justify-between pb-3 border-b border-borderSubtle">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-[#E6552B]" />
          <h4 className="text-[13px] font-bold text-inkPrimary">Transaction Filters</h4>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-inkMuted hover:text-inkPrimary p-1 rounded-md transition-colors cursor-pointer"
          aria-label="Close filters"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* STATUS */}
      <div className="space-y-1">
        <label className="block text-[10.5px] font-bold text-inkSecondary uppercase tracking-wider">
          STATUS
        </label>
        <select
          value={statusFilter}
          onChange={(e) => onStatusChange?.(e.target.value)}
          className="w-full h-9 px-3 rounded-xl bg-subtle/70 border border-borderDefault text-xs font-medium text-inkPrimary focus:outline-none focus:border-brand focus:bg-surface"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      {/* TRANSACTION ID */}
      <div className="space-y-1">
        <label className="block text-[10.5px] font-bold text-inkSecondary uppercase tracking-wider">
          TRANSACTION ID
        </label>
        <input
          type="text"
          value={txnIdFilter}
          onChange={(e) => onTxnIdChange?.(e.target.value)}
          placeholder="Enter Txn ID"
          className="w-full h-9 px-3 rounded-xl bg-subtle/70 border border-borderDefault text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-brand focus:bg-surface"
        />
      </div>

      {/* DATE RANGE */}
      <div className="space-y-1">
        <label className="block text-[10.5px] font-bold text-inkSecondary uppercase tracking-wider">
          DATE RANGE
        </label>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="block text-[10px] text-inkMuted mb-0.5 font-medium">From</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => onFromDateChange?.(e.target.value)}
              className="w-full h-8.5 px-2.5 rounded-lg bg-subtle/70 border border-borderDefault text-xs text-inkPrimary focus:outline-none focus:border-brand focus:bg-surface"
            />
          </div>
          <div>
            <span className="block text-[10px] text-inkMuted mb-0.5 font-medium">To</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => onToDateChange?.(e.target.value)}
              className="w-full h-8.5 px-2.5 rounded-lg bg-subtle/70 border border-borderDefault text-xs text-inkPrimary focus:outline-none focus:border-brand focus:bg-surface"
            />
          </div>
        </div>
      </div>

      {/* TRANSACTION TYPE (Settlement Ledger) OR ENTRY FLOW (Main Ledger) */}
      {isSettlement ? (
        <div className="space-y-1">
          <label className="block text-[10.5px] font-bold text-inkSecondary uppercase tracking-wider">
            TRANSACTION TYPE
          </label>
          <select
            value={txnTypeFilter}
            onChange={(e) => onTxnTypeChange?.(e.target.value)}
            className="w-full h-9 px-3 rounded-xl bg-subtle/70 border border-borderDefault text-xs font-medium text-inkPrimary focus:outline-none focus:border-brand focus:bg-surface"
          >
            {SETTLEMENT_TRANSACTION_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div className="space-y-1">
          <label className="block text-[10.5px] font-bold text-inkSecondary uppercase tracking-wider">
            ENTRY FLOW
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => onEntryFlowChange?.('all')}
              className={`h-8 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                entryFlow === 'all'
                  ? 'bg-[#0F1E3D] text-white shadow-xs'
                  : 'bg-subtle text-inkSecondary hover:text-inkPrimary border border-borderDefault'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => onEntryFlowChange?.('credit')}
              className={`h-8 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                entryFlow === 'credit'
                  ? 'bg-[#0F1E3D] text-white shadow-xs'
                  : 'bg-subtle text-inkSecondary hover:text-inkPrimary border border-borderDefault'
              }`}
            >
              Credits (+)
            </button>
            <button
              type="button"
              onClick={() => onEntryFlowChange?.('debit')}
              className={`h-8 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                entryFlow === 'debit'
                  ? 'bg-[#0F1E3D] text-white shadow-xs'
                  : 'bg-subtle text-inkSecondary hover:text-inkPrimary border border-borderDefault'
              }`}
            >
              Debits (-)
            </button>
          </div>
        </div>
      )}

      {/* Footer Actions */}
      <div className="pt-2 border-t border-borderSubtle grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onReset}
          className="h-9 rounded-xl border border-borderDefault text-xs font-bold text-inkSecondary hover:text-inkPrimary hover:bg-subtle transition-colors cursor-pointer"
        >
          Reset
        </button>
        <button
          type="button"
          onClick={onApply}
          className={`h-9 rounded-xl text-white text-xs font-bold shadow-xs transition-colors cursor-pointer ${
            isSettlement
              ? 'bg-[#00B074] hover:bg-[#009e68]'
              : 'bg-[#243C88] hover:bg-[#1E3A8A]'
          }`}
        >
          Apply Filters
        </button>
      </div>
    </div>
  )
}
