import { useEffect, useMemo, useState } from 'react'
import { X } from 'lucide-react'

const SUGGESTION_COUNT = 5
const MIN_RANGE_RATIO = 0.85

/**
 * Generates 5 unique random whole-number amounts between 85% and 100%
 * of the user-entered amount (inclusive), sorted ascending.
 */
function generateRandomAmounts(baseAmount) {
  const max = Math.floor(Number(baseAmount))
  if (!Number.isFinite(max) || max < 1) return []

  const min = Math.max(1, Math.floor(max * MIN_RANGE_RATIO))
  const rangeSize = max - min + 1

  if (rangeSize <= SUGGESTION_COUNT) {
    return Array.from({ length: rangeSize }, (_, idx) => min + idx)
  }

  const unique = new Set()
  while (unique.size < SUGGESTION_COUNT) {
    const value = Math.floor(Math.random() * rangeSize) + min
    unique.add(value)
  }

  return Array.from(unique).sort((a, b) => a - b)
}

function formatInr(value) {
  return Number(value).toLocaleString('en-IN')
}

export default function AddMoneyAmountModal({
  isOpen,
  plan,
  onClose,
  onSubmitPayment,
}) {
  const [enteredAmount, setEnteredAmount] = useState('')
  const [selectedAmount, setSelectedAmount] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) {
      setEnteredAmount('')
      setSelectedAmount(null)
      setError('')
    }
  }, [isOpen, plan?.id])

  useEffect(() => {
    if (!isOpen) return undefined
    const handleEsc = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [isOpen, onClose])

  const suggestedAmounts = useMemo(
    () => generateRandomAmounts(enteredAmount),
    [enteredAmount],
  )

  const handleAmountChange = (event) => {
    const raw = event.target.value
    setEnteredAmount(raw)
    setSelectedAmount(null)
    if (error) setError('')
  }

  const handleSelectSuggestion = (value) => {
    setSelectedAmount(value)
    if (error) setError('')
  }

  const handlePay = (settlementType) => {
    const numericEntered = Number(enteredAmount)
    if (!Number.isFinite(numericEntered) || numericEntered < 1) {
      setError('Please enter a valid amount.')
      return
    }

    if (suggestedAmounts.length > 0 && selectedAmount === null) {
      setError('Please select one amount from the options above.')
      return
    }

    const finalAmount = selectedAmount ?? Math.floor(numericEntered)
    onSubmitPayment?.({
      plan,
      amount: finalAmount.toFixed(2),
      settlementType,
      product: `Add Money (${plan?.name || 'Plan'}) - ${settlementType}`,
    })
    onClose?.()
  }

  if (!isOpen || !plan) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/50 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-money-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-borderDefault bg-surface p-6 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-borderSubtle">
          <div>
            <h2
              id="add-money-modal-title"
              className="text-[17px] font-bold text-inkPrimary leading-tight"
            >
              {plan.name}
            </h2>
            {plan.subtitle && (
              <p className="text-[12px] text-inkMuted mt-0.5">{plan.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-inkMuted hover:text-inkPrimary hover:bg-subtle transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="add-money-amount-input"
              className="block text-[13px] font-semibold text-inkSecondary mb-2"
            >
              Enter Amount
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] font-semibold text-inkMuted">
                ₹
              </span>
              <input
                id="add-money-amount-input"
                type="number"
                inputMode="decimal"
                min="1"
                step="1"
                autoComplete="off"
                value={enteredAmount}
                onChange={handleAmountChange}
                className="w-full h-11 pl-8 pr-4 rounded-xl bg-subtle border border-borderDefault text-[15px] font-semibold tabular-nums text-inkPrimary focus:outline-none focus:bg-surface focus:border-[#243C88] transition-colors"
              />
            </div>
          </div>

          {suggestedAmounts.length > 0 && (
            <div>
              <p className="text-[13px] font-semibold text-inkSecondary mb-2.5">
                Select one
              </p>
              <div className="grid grid-cols-5 gap-2">
                {suggestedAmounts.map((value) => {
                  const isActive = selectedAmount === value
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => handleSelectSuggestion(value)}
                      className={`h-10 rounded-lg border text-[13px] font-semibold tabular-nums transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#243C88] border-[#243C88] text-white shadow-sm'
                          : 'bg-surface border-borderDefault text-inkPrimary hover:border-[#243C88]/60 hover:bg-brandTint/50'
                      }`}
                    >
                      ₹{formatInr(value)}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {error && (
            <p className="text-[12px] font-medium text-rose-600">{error}</p>
          )}

          {/* Actions */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => handlePay('Instant Pay')}
              className="h-11 rounded-xl text-[13.5px] font-semibold text-white transition-all hover:opacity-95 shadow-xs cursor-pointer"
              style={{
                background: 'linear-gradient(135deg, #0F1E3D 0%, #243C88 100%)',
              }}
            >
              Instant Pay
            </button>
            <button
              type="button"
              onClick={() => handlePay('T+1 Pay')}
              className="h-11 rounded-xl border border-[#243C88] bg-surface hover:bg-brandTint text-[13.5px] font-semibold text-[#243C88] transition-colors cursor-pointer"
            >
              T+1 Pay
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}