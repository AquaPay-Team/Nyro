import { useState, useEffect } from 'react'

const TRANSFER_TYPES = ['IMPS', 'NEFT', 'RTGS']

/**
 * Transfer Payout modal opened when clicking Pay on a verified beneficiary row.
 */
export default function TransferPayoutModal({
  beneficiary,
  onClose,
  onSubmitPayout,
}) {
  const [transferType, setTransferType] = useState('IMPS')
  const [amount, setAmount] = useState('1000.00')
  const [error, setError] = useState('')

  useEffect(() => {
    if (beneficiary) {
      setTransferType(beneficiary.transferType || 'IMPS')
      setAmount('1000.00')
      setError('')
    }
  }, [beneficiary])

  if (!beneficiary) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    const numericAmount = parseFloat(amount)
    if (!numericAmount || numericAmount <= 0) {
      setError('Please enter a valid payout amount.')
      return
    }
    setError('')
    onSubmitPayout({
      beneficiary,
      transferType,
      amount: numericAmount.toFixed(2),
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-[2px] p-4">
      <div className="bg-surface border border-borderDefault rounded-2xl max-w-md w-full p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-borderSubtle">
          <h3 className="text-[16px] font-bold text-inkPrimary leading-snug">
            Transfer Payout
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-inkMuted hover:text-inkPrimary p-1 rounded-lg hover:bg-subtle transition-colors cursor-pointer"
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
              value={beneficiary.accountNumber}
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
              onChange={(e) => setTransferType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#243C88]/60 bg-surface text-[13px] font-medium text-inkPrimary focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15 cursor-pointer"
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
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] font-semibold text-inkPrimary focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15 tabular-nums"
            />
          </div>

          {error && (
            <p className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-[13px] font-semibold text-inkPrimary transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#243C88] hover:bg-[#1E3A8A] text-white text-[13px] font-semibold transition-colors shadow-xs cursor-pointer"
            >
              Process Payout
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
