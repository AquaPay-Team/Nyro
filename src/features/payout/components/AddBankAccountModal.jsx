import { useState, useEffect } from 'react'
import { useBanksQuery } from '../../../hooks/queries/usePayoutQuery'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Modal dialog for adding and registering a new beneficiary bank account:
 * 1. Live Bank Select -> 2. Account Number -> 3. Auto-fetched IFSC -> 4. Holder Name -> 5. Email -> Add Bank
 */
export default function AddBankAccountModal({
  isOpen,
  onClose,
  onAddAccount,
  isSubmitting = false,
  submitError = '',
}) {
  const [bankName, setBankName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [ifscCode, setIfscCode] = useState('')
  const [holderName, setHolderName] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')

  const {
    data: bankOptions = [],
    isLoading: isLoadingBanks,
    isError: isBanksError,
    error: banksError,
    refetch: refetchBanks,
  } = useBanksQuery(isOpen)

  useEffect(() => {
    if (isOpen) {
      setBankName('')
      setAccountNumber('')
      setIfscCode('')
      setHolderName('')
      setEmail('')
      setError('')
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) onClose?.()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isSubmitting, onClose])

  if (!isOpen) return null

  const handleBankChange = (e) => {
    const nextBank = e.target.value
    setBankName(nextBank)
    setError('')

    const matchedBank = bankOptions.find((b) => b.name === nextBank)
    if (matchedBank?.defaultIfsc) {
      setIfscCode(matchedBank.defaultIfsc)
    } else {
      setIfscCode('')
    }
  }

  const handleAccountChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '')
    setAccountNumber(digits)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!bankName.trim()) {
      setError('Please select a bank.')
      return
    }
    if (accountNumber.length < 6) {
      setError('Please enter a valid account number (at least 6 digits).')
      return
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode.trim())) {
      setError('Please enter a valid 11-character IFSC code (e.g. PUNB0244200).')
      return
    }
    if (!holderName.trim()) {
      setError('Please enter the account holder name.')
      return
    }
    const cleanEmail = email.trim().toLowerCase()
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError('Please enter a valid email address.')
      return
    }

    setError('')
    await onAddAccount({
      bank: bankName.trim().toUpperCase(),
      accountNumber,
      ifsc: ifscCode.trim().toUpperCase(),
      name: holderName.trim(),
      email: cleanEmail,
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
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 mb-5 border-b border-borderSubtle">
          <div>
            <h3 className="text-[16px] font-bold text-inkPrimary leading-snug">
              Add Bank Account
            </h3>
            <p className="text-[12px] text-inkMuted mt-0.5">
              Select bank and enter account details to register beneficiary.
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

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          {/* 1. Select Bank (Live API) */}
          <div>
            <label
              htmlFor="add-bank-name"
              className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
            >
              Select Bank
            </label>
            <select
              id="add-bank-name"
              value={bankName}
              onChange={handleBankChange}
              disabled={isLoadingBanks}
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] font-medium text-inkPrimary focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15 cursor-pointer"
            >
              <option value="">
                {isLoadingBanks ? 'Loading banks...' : '-- Select Bank --'}
              </option>
              {bankOptions.map((bank) => (
                <option key={bank.id || bank.name} value={bank.name}>
                  {bank.name}
                </option>
              ))}
            </select>
            {isBanksError && (
              <div className="mt-1.5 flex items-center justify-between gap-2 text-[11.5px] text-rose-600 dark:text-rose-400">
                <span>{banksError?.message || 'Unable to load bank list.'}</span>
                <button
                  type="button"
                  onClick={() => refetchBanks()}
                  className="font-semibold underline cursor-pointer shrink-0"
                >
                  Retry
                </button>
              </div>
            )}
          </div>

          {/* 2. Bank Account Number */}
          <div>
            <label
              htmlFor="add-bank-acc"
              className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
            >
              Bank Account Number
            </label>
            <input
              id="add-bank-acc"
              name="bank_account_number_no_autofill"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={18}
              value={accountNumber}
              onChange={handleAccountChange}
              placeholder="e.g. 9922000100063271"
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15 tabular-nums"
            />
          </div>

          {/* 3. IFSC Code (Read-only) */}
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
              readOnly
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-subtle/50 text-[13px] font-medium text-inkSecondary uppercase focus:outline-none cursor-not-allowed tabular-nums"
            />
          </div>

          {/* 4. Account Holder Name */}
          <div>
            <label
              htmlFor="beneficiary-holder-field"
              className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
            >
              Account Holder Name
            </label>
            <input
              id="beneficiary-holder-field"
              name="beneficiary_holder_no_autofill"
              type="text"
              autoComplete="new-password"
              value={holderName}
              onChange={(e) => {
                setHolderName(e.target.value)
                setError('')
              }}
              placeholder="e.g. Shubham"
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15"
            />
          </div>

          {/* 5. Email Address (Required for v3 beneficiary register) */}
          <div>
            <label
              htmlFor="beneficiary-email-field"
              className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
            >
              Email Address <span className="text-rose-500">*</span>
            </label>
            <input
              id="beneficiary-email-field"
              name="beneficiary_email_no_autofill"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setError('')
              }}
              placeholder="e.g. name@gmail.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15"
            />
          </div>

          {(error || submitError) && (
            <p className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
              {error || submitError}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-[13px] font-semibold text-inkPrimary transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-lg text-white text-[13px] font-semibold transition-colors shadow-xs cursor-pointer btn-brand disabled:opacity-60"
            >
              {isSubmitting ? 'Registering...' : 'Add Bank'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
