import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react'
import { useAuth } from '../../core/auth/AuthProvider'
import { PATHS } from '../../routes/paths'
import { isValidUpiVpa, upiPayoutService } from '../../services/services/upiPayoutService'
import { sanitizeErrorMessage } from '../../utils/errorHandler'

/**
 * UPI Payout Service (/user/services/upi-payout).
 * Simple 3-field Scan & Pay form: Amount, UPI ID, Beneficiary Name.
 */
export default function UpiPayoutView({ onSubmitEntry, onShowToast }) {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [amount, setAmount] = useState('')
  const [upiVpa, setUpiVpa] = useState('')
  const [beneficiaryName, setBeneficiaryName] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [result, setResult] = useState(null)

  const submitLockRef = useRef(false)

  const handleReset = () => {
    setAmount('')
    setUpiVpa('')
    setBeneficiaryName('')
    setError('')
    setResult(null)
    submitLockRef.current = false
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitLockRef.current || isSubmitting) return

    const cleanAmount = amount.trim()
    const numericAmount = Number(cleanAmount)
    const cleanVpa = upiVpa.trim()
    const cleanName = beneficiaryName.trim()

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid amount.')
      return
    }
    if (!isValidUpiVpa(cleanVpa)) {
      setError('Enter a valid UPI ID (e.g. name@bank).')
      return
    }
    if (!cleanName) {
      setError('Enter beneficiary name.')
      return
    }

    submitLockRef.current = true
    setError('')
    setIsSubmitting(true)

    try {
      const res = await upiPayoutService.initiateUpiPayout({
        amount: cleanAmount,
        upiVpa: cleanVpa,
        beneficiaryName: cleanName,
        purpose: 'UPI Payout',
        emailId: user?.email,
        mobile: user?.mobile || user?.phone,
        userId: user?.id,
      })

      setResult(res)
      onShowToast?.(res.message)

      if (String(res.status || '').toUpperCase() !== 'FAILED') {
        await onSubmitEntry?.({
          amount: numericAmount.toFixed(2),
          product: `UPI Payout · ${cleanName}`,
        })
      }
    } catch (err) {
      const msg = sanitizeErrorMessage(err, 'UPI Payout failed. Please try again.')
      setError(msg)
      onShowToast?.(msg)
    } finally {
      setIsSubmitting(false)
      submitLockRef.current = false
    }
  }

  return (
    <section className="max-w-lg mx-auto space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[11px] font-medium text-inkMuted mb-0.5"
          >
            <button
              type="button"
              onClick={() => navigate(PATHS.USER_DASHBOARD)}
              className="hover:text-inkPrimary transition-colors cursor-pointer"
            >
              Dashboard
            </button>
            <span>/</span>
            <span className="text-inkSecondary">Services</span>
            <span>/</span>
            <span className="text-inkPrimary font-semibold truncate">UPI Payout</span>
          </nav>
          <h1 className="text-[20px] font-bold text-inkPrimary tracking-tight">
            UPI Payout
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate(PATHS.USER_DASHBOARD)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-inkSecondary" />
          <span>Back</span>
        </button>
      </div>

      {result ? (
        <div className="bg-surface border border-borderDefault rounded-2xl shadow-sm p-6 space-y-5">
          <div className="flex items-start gap-3">
            {String(result.status).toLowerCase() === 'pending' ? (
              <Clock className="w-6 h-6 text-amber-500 shrink-0 mt-0.5" />
            ) : String(result.status).toLowerCase() === 'failed' ? (
              <XCircle className="w-6 h-6 text-rose-500 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0 mt-0.5" />
            )}
            <div className="min-w-0">
              <h2 className="text-[15px] font-bold text-inkPrimary">
                UPI Payout {result.status}
              </h2>
              <p className="text-xs text-inkMuted mt-0.5">{result.message}</p>
            </div>
          </div>

          <div className="rounded-xl bg-subtle/40 border border-borderSubtle p-4 space-y-2 text-[12.5px]">
            <div className="flex justify-between gap-3">
              <span className="text-inkMuted">Amount</span>
              <span className="font-bold text-inkPrimary tabular-nums">
                ₹{Number(result.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-inkMuted">UPI ID</span>
              <span className="font-semibold text-inkPrimary break-all">{result.upiVpa}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-inkMuted">Beneficiary</span>
              <span className="font-semibold text-inkPrimary">{result.beneficiaryName}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-inkMuted">TXN ID</span>
              <span className="font-mono text-[11.5px] font-semibold text-inkPrimary">
                {result.txnid}
              </span>
            </div>
            {result.utr && (
              <div className="flex justify-between gap-3">
                <span className="text-inkMuted">UTR</span>
                <span className="font-mono text-[11.5px] font-semibold text-inkPrimary">
                  {result.utr}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="px-5 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
            >
              New Payout
            </button>
            <button
              type="button"
              onClick={() => navigate(PATHS.USER_DASHBOARD)}
              className="px-6 py-2 rounded-lg text-white text-xs font-semibold btn-brand cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-surface border border-borderDefault rounded-2xl shadow-sm p-6 space-y-5"
        >
          <h2 className="text-[16px] font-bold text-inkPrimary">Scan &amp; Pay</h2>

          <div className="space-y-4">
            {/* Amount */}
            <div>
              <label
                htmlFor="upi-payout-amount"
                className="block text-[12.5px] font-semibold text-inkPrimary mb-1.5"
              >
                Amount
              </label>
              <div className="flex items-stretch h-10 rounded-lg border border-borderDefault bg-surface overflow-hidden focus-within:border-brand transition-colors">
                <span className="inline-flex items-center justify-center w-10 bg-brandTint/60 border-r border-borderDefault text-[13px] font-bold text-brand shrink-0">
                  ₹
                </span>
                <input
                  id="upi-payout-amount"
                  type="number"
                  min="1"
                  step="0.01"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value)
                    setError('')
                  }}
                  placeholder="Enter amount"
                  disabled={isSubmitting}
                  className="flex-1 px-3 bg-transparent text-[13px] font-medium text-inkPrimary placeholder:text-inkMuted focus:outline-none tabular-nums"
                />
              </div>
            </div>

            {/* UPI ID */}
            <div>
              <label
                htmlFor="upi-payout-vpa"
                className="block text-[12.5px] font-semibold text-inkPrimary mb-1.5"
              >
                UPI ID
              </label>
              <input
                id="upi-payout-vpa"
                type="text"
                value={upiVpa}
                onChange={(e) => {
                  setUpiVpa(e.target.value.trim())
                  setError('')
                }}
                placeholder="name@bank"
                disabled={isSubmitting}
                className="w-full h-10 px-3 rounded-lg border border-borderDefault bg-surface text-[13px] font-medium text-inkPrimary placeholder:text-inkMuted focus:border-brand focus:outline-none transition-colors"
              />
            </div>

            {/* Beneficiary Name */}
            <div>
              <label
                htmlFor="upi-payout-name"
                className="block text-[12.5px] font-semibold text-inkPrimary mb-1.5"
              >
                Beneficiary Name
              </label>
              <input
                id="upi-payout-name"
                type="text"
                value={beneficiaryName}
                onChange={(e) => {
                  setBeneficiaryName(e.target.value)
                  setError('')
                }}
                placeholder="Enter beneficiary name"
                disabled={isSubmitting}
                className="w-full h-10 px-3 rounded-lg border border-borderDefault bg-surface text-[13px] font-medium text-inkPrimary placeholder:text-inkMuted focus:border-brand focus:outline-none transition-colors"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          {/* Cancel / Pay Buttons */}
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate(PATHS.USER_DASHBOARD)}
              disabled={isSubmitting}
              className="btn-secondary min-w-[116px] h-10 px-5 rounded-lg text-[13px] font-semibold disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-brand min-w-[116px] h-10 px-5 inline-flex items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Paying...</span>
                </>
              ) : (
                <span>Pay</span>
              )}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
