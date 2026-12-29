import { useState, useEffect } from 'react'

const TRANSFER_TYPES = ['IMPS']
const MIN_PAYOUT_AMOUNT = 100
const MAX_PAYOUT_AMOUNT = 100000

const maskAccount = (val = '') => {
  const clean = String(val).trim()
  if (clean.length <= 4) return clean
  return `${'X'.repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`
}

export default function TransferPayoutModal({
  beneficiary,
  remainingLimit = null,
  isSubmitting = false,
  submitError = '',
  onClose,
  onSubmitPayout,
}) {
  const [transferType, setTransferType] = useState('IMPS')
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (beneficiary) {
      setTransferType('IMPS')
      setAmount('')
      setError('')
    }
  }, [beneficiary])

  useEffect(() => {
    if (!beneficiary) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) onClose?.()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [beneficiary, isSubmitting, onClose])

  if (!beneficiary) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    if (isSubmitting) return
    if (beneficiary.id === undefined || beneficiary.id === null || String(beneficiary.id).trim() === '') {
      setError('Beneficiary ID is missing. Please refresh the list and try again.')
      return
    }
    const numericAmount = parseFloat(amount)
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid payout amount.')
      return
    }
    if (numericAmount < MIN_PAYOUT_AMOUNT || numericAmount > MAX_PAYOUT_AMOUNT) {
      setError(`Amount must be between ₹${MIN_PAYOUT_AMOUNT} and ₹${MAX_PAYOUT_AMOUNT.toLocaleString('en-IN')}.`)
      return
    }
    if (
      remainingLimit !== null &&
      remainingLimit !== undefined &&
      Number.isFinite(Number(remainingLimit)) &&
      numericAmount > Number(remainingLimit)
    ) {
      setError(
        `Amount exceeds remaining customer limit (₹${Number(remainingLimit).toLocaleString('en-IN')}).`,
      )
      return
    }
    setError('')
    onSubmitPayout({
      beneficiary,
      transferType: 'IMPS',
      amount: numericAmount.toFixed(2),
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-sm p-4"
      onClick={() => {
        if (!isSubmitting) onClose?.()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="nyro-modal-in bg-surface border border-borderDefault rounded-2xl max-w-md w-full p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-borderSubtle">
          <div>
            <h3 className="text-[16px] font-bold text-inkPrimary leading-snug">
              Transfer Payout
            </h3>
            <p className="text-[12px] text-inkMuted mt-0.5">
              Review beneficiary details and enter transfer amount.
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close modal"
            className="text-inkMuted hover:text-inkPrimary p-1.5 rounded-lg hover:bg-subtle transition-colors cursor-pointer disabled:opacity-50"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl border border-borderSubtle bg-subtle/60 divide-y divide-borderSubtle text-[12.5px]">
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <span className="text-inkMuted">Bank Name</span>
              <span className="font-semibold text-inkPrimary text-right">{beneficiary.bank}</span>
            </div>
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <span className="text-inkMuted">IFSC Code</span>
              <span className="font-mono font-semibold text-inkPrimary tabular-nums">{beneficiary.ifsc}</span>
            </div>
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <span className="text-inkMuted">Account Number</span>
              <span className="font-semibold text-inkPrimary tabular-nums">{maskAccount(beneficiary.accountNumber)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <span className="text-inkMuted">Account Holder</span>
              <span className="font-semibold text-inkPrimary text-right">{beneficiary.name}</span>
            </div>
          </div>

          <div>
            <label
              htmlFor="transfer-payout-type"
              className="block text-[12px] font-semibold text-[#2E489E] dark:text-blue-400 mb-1.5"
            >
              Transfer Type
            </label>
            <select
              id="transfer-payout-type"
              value={transferType}
              disabled={isSubmitting}
              onChange={(e) => setTransferType(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#2E489E]/50 bg-surface text-[13px] font-semibold text-inkPrimary focus:outline-none focus:border-[#2E489E] focus:ring-2 focus:ring-[#2E489E]/15 cursor-pointer disabled:opacity-60 transition-all"
            >
              {TRANSFER_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="transfer-payout-amount"
              className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
            >
              Amount (INR)
            </label>
            <input
              id="transfer-payout-amount"
              type="number"
              min={MIN_PAYOUT_AMOUNT}
              max={MAX_PAYOUT_AMOUNT}
              step="0.01"
              value={amount}
              disabled={isSubmitting}
              onChange={(e) => {
                setAmount(e.target.value)
                if (error) setError('')
              }}
              placeholder="Min ₹100 – Max ₹1,00,000"
              className="w-full h-11 px-3.5 rounded-xl border border-borderDefault bg-surface text-[14px] font-bold text-inkPrimary placeholder:text-inkMuted placeholder:font-normal focus:outline-none focus:border-[#2E489E] focus:ring-2 focus:ring-[#2E489E]/15 tabular-nums disabled:opacity-60 transition-all"
            />
          </div>

          {(error || submitError) && (
            <p className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
              {error || submitError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-borderSubtle">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-[13px] font-semibold text-inkPrimary transition-all duration-150 active:scale-[0.98] cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-5 rounded-xl text-white text-[13px] font-semibold transition-all duration-150 active:scale-[0.98] shadow-sm shadow-[#2E489E]/20 cursor-pointer btn-brand disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Processing...' : 'Process Payout'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}