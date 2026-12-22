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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-[2px] p-4"
      onClick={() => {
        if (!isSubmitting) onClose?.()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-surface border border-borderDefault rounded-2xl max-w-md w-full p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-borderSubtle">
          <h3 className="text-[16px] font-bold text-inkPrimary leading-snug">
            Transfer Payout
          </h3>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close modal"
            className="text-inkMuted hover:text-inkPrimary p-1 rounded-lg hover:bg-subtle transition-colors cursor-pointer disabled:opacity-50"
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
          <div>
            <label className="block text-[11.5px] font-medium text-inkMuted mb-1">
              Bank Name
            </label>
            <input
              type="text"
              readOnly
              value={beneficiary.bank}
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-subtle/50 text-[13px] font-medium text-inkSecondary focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11.5px] font-medium text-inkMuted mb-1">
              IFSC Code
            </label>
            <input
              type="text"
              readOnly
              value={beneficiary.ifsc}
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-subtle/50 text-[13px] font-medium text-inkSecondary focus:outline-none tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11.5px] font-medium text-inkMuted mb-1">
              Account Number
            </label>
            <input
              type="text"
              readOnly
              value={maskAccount(beneficiary.accountNumber)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-subtle/50 text-[13px] font-medium text-inkSecondary focus:outline-none tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11.5px] font-medium text-inkMuted mb-1">
              Account Holder Name
            </label>
            <input
              type="text"
              readOnly
              value={beneficiary.name}
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-subtle/50 text-[13px] font-medium text-inkSecondary focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="transfer-payout-type"
              className="block text-[11.5px] font-medium text-[#243C88] dark:text-blue-400 mb-1"
            >
              Transfer Type
            </label>
            <select
              id="transfer-payout-type"
              value={transferType}
              disabled={isSubmitting}
              onChange={(e) => setTransferType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#243C88]/60 bg-surface text-[13px] font-medium text-inkPrimary focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15 cursor-pointer disabled:opacity-60"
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
              className="block text-[11.5px] font-medium text-inkMuted mb-1"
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] font-semibold text-inkPrimary focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15 tabular-nums disabled:opacity-60"
            />
          </div>

          {(error || submitError) && (
            <p className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
              {error || submitError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-[13px] font-semibold text-inkPrimary transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-white text-[13px] font-semibold transition-colors shadow-xs cursor-pointer btn-brand disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Processing...' : 'Process Payout'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}