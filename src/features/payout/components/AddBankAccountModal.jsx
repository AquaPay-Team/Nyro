import { useState, useEffect } from 'react'

const BANK_SUGGESTIONS = [
  'STATE BANK OF INDIA',
  'HDFC BANK',
  'ICICI BANK',
  'KOTAK MAHINDRA BANK LTD',
  'AXIS BANK',
  'INDUSIND BANK',
  'YES BANK',
  'PUNJAB NATIONAL BANK',
  'BANK OF BARODA',
]

const TRANSFER_TYPES = ['IMPS', 'NEFT', 'RTGS']

/**
 * Modal dialog for adding a new beneficiary bank account in Payout Management.
 */
export default function AddBankAccountModal({ isOpen, onClose, onAddAccount }) {
  const [bankName, setBankName] = useState('')
  const [ifscCode, setIfscCode] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [holderName, setHolderName] = useState('')
  const [transferType, setTransferType] = useState('IMPS')
  const [error, setError] = useState('')

  useEffect(() => {
    if (isOpen) {
      setBankName('')
      setIfscCode('')
      setAccountNumber('')
      setHolderName('')
      setTransferType('IMPS')
      setError('')
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!bankName.trim()) {
      setError('Please enter a bank name.')
      return
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode.trim())) {
      setError('Please enter a valid 11-character IFSC code (e.g. SBIN0004343).')
      return
    }
    if (accountNumber.length < 6) {
      setError('Please enter a valid account number (at least 6 digits).')
      return
    }
    if (!holderName.trim()) {
      setError('Please enter the account holder name.')
      return
    }

    setError('')
    onAddAccount({
      bank: bankName.trim().toUpperCase(),
      ifsc: ifscCode.trim().toUpperCase(),
      accountNumber,
      name: holderName.trim(),
      transferType,
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-[2px] p-4">
      <div className="bg-surface border border-borderDefault rounded-2xl max-w-md w-full p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 mb-5 border-b border-borderSubtle">
          <div>
            <h3 className="text-[16px] font-bold text-inkPrimary leading-snug">
              Add Bank Account
            </h3>
            <p className="text-[12px] text-inkMuted mt-0.5">
              Enter beneficiary bank details.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-inkMuted hover:text-inkPrimary p-1.5 rounded-lg hover:bg-subtle transition-colors cursor-pointer"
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
            <label
              htmlFor="add-bank-name"
              className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
            >
              Bank Name
            </label>
            <input
              id="add-bank-name"
              type="text"
              list="nyro-bank-suggestions"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="e.g. STATE BANK OF INDIA"
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary placeholder:text-inkMuted uppercase focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15"
            />
            <datalist id="nyro-bank-suggestions">
              {BANK_SUGGESTIONS.map((bank) => (
                <option key={bank} value={bank} />
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="add-bank-ifsc"
              className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
            >
              IFSC Code
            </label>
            <input
              id="add-bank-ifsc"
              type="text"
              maxLength={11}
              value={ifscCode}
              onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
              placeholder="e.g. SBIN0004343"
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary placeholder:text-inkMuted uppercase focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15 tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="add-bank-acc"
              className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
            >
              Account Number
            </label>
            <input
              id="add-bank-acc"
              type="text"
              inputMode="numeric"
              maxLength={18}
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 39794599135"
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15 tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="add-bank-holder"
              className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
            >
              Account Holder Name
            </label>
            <input
              id="add-bank-holder"
              type="text"
              value={holderName}
              onChange={(e) => setHolderName(e.target.value)}
              placeholder="e.g. Mr. Viral Jain"
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15"
            />
          </div>

          <div>
            <label
              htmlFor="add-bank-transfer-type"
              className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
            >
              Transfer Type
            </label>
            <select
              id="add-bank-transfer-type"
              value={transferType}
              onChange={(e) => setTransferType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15 cursor-pointer"
            >
              {TRANSFER_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <p className="rounded-xl bg-subtle/70 border border-borderSubtle px-3.5 py-2.5 text-[11.5px] text-inkMuted leading-relaxed">
            IFSC is branch-specific. Enter the IFSC printed on the beneficiary&apos;s
            bank details and verify it before processing a payout.
          </p>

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
              Add Account
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
