import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  AtSign,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  ScanLine,
  ShieldCheck,
  User,
  XCircle,
} from 'lucide-react'
import { useAuth } from '../../core/auth/AuthProvider'
import { PATHS } from '../../routes/paths'
import { isValidUpiVpa, upiPayoutService } from '../../services/services/upiPayoutService'
import { sanitizeErrorMessage } from '../../utils/errorHandler'

const QUICK_AMOUNTS = [500, 1000, 2000, 5000]

/**
 * UPI Payout Service (/user/services/upi-payout).
 * Clean Modern Fintech Sheet with Scan & Pay Header.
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
  const isVpaValid = upiVpa.trim().length > 0 && isValidUpiVpa(upiVpa.trim())
  const numericAmount = Number(amount.trim() || 0)
  const hasValidAmount = Number.isFinite(numericAmount) && numericAmount > 0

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
    const parsedAmount = Number(cleanAmount)
    const cleanVpa = upiVpa.trim()
    const cleanName = beneficiaryName.trim()

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Enter a valid amount.')
      return
    }
    if (!isValidUpiVpa(cleanVpa)) {
      setError('Enter a valid UPI ID (e.g. rohit.sharma@okaxis).')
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
          amount: parsedAmount.toFixed(2),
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
    <section className="max-w-xl mx-auto space-y-5 pb-10">
      {/* Clean Header */}
      <div className="nyro-slide-left flex items-center justify-between gap-3">
        <div className="min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[11.5px] font-medium text-inkMuted mb-0.5"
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
          <h1 className="text-[22px] font-bold text-inkPrimary tracking-tight leading-tight">
            UPI Payout
          </h1>
        </div>

        <button
          type="button"
          onClick={() => navigate(PATHS.USER_DASHBOARD)}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-[12.5px] font-semibold text-inkPrimary transition-all duration-150 active:scale-95 cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-inkSecondary" />
          <span>Back</span>
        </button>
      </div>

      {/* Main Card */}
      {result ? (
        <div className="nyro-modal-in bg-surface border border-borderDefault rounded-2xl shadow-sm overflow-hidden">
          <div className="flex items-center gap-3.5 px-6 py-5 bg-subtle/60 border-b border-borderSubtle">
            {String(result.status).toLowerCase() === 'pending' ? (
              <span className="nyro-pop-in inline-flex items-center justify-center w-11 h-11 rounded-full bg-amber-500/15 text-amber-600 shrink-0">
                <Clock className="w-5 h-5" />
              </span>
            ) : String(result.status).toLowerCase() === 'failed' ? (
              <span className="nyro-pop-in inline-flex items-center justify-center w-11 h-11 rounded-full bg-rose-500/15 text-rose-600 shrink-0">
                <XCircle className="w-5 h-5" />
              </span>
            ) : (
              <span className="nyro-pop-in inline-flex items-center justify-center w-11 h-11 rounded-full bg-emerald-500/15 text-emerald-600 shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="text-[16px] font-bold text-inkPrimary">
                UPI Payout {result.status}
              </h2>
              <p className="text-[12.5px] text-inkMuted mt-0.5 truncate">{result.message}</p>
            </div>
          </div>

          <div className="divide-y divide-borderSubtle text-[13px]">
            <div className="flex items-center justify-between gap-4 px-6 py-3.5">
              <span className="text-inkMuted">Amount</span>
              <span className="font-bold text-[#0F1E3D] dark:text-white tabular-nums text-[15px]">
                ₹{Number(result.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 px-6 py-3.5">
              <span className="text-inkMuted">UPI ID</span>
              <span className="font-semibold text-inkPrimary break-all text-right">
                {result.upiVpa}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 px-6 py-3.5">
              <span className="text-inkMuted">Beneficiary</span>
              <span className="font-semibold text-inkPrimary text-right">
                {result.beneficiaryName}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 px-6 py-3.5">
              <span className="text-inkMuted">TXN ID</span>
              <span className="font-mono text-[12px] font-semibold text-inkPrimary text-right">
                {result.txnid}
              </span>
            </div>
            {result.utr && (
              <div className="flex items-center justify-between gap-4 px-6 py-3.5">
                <span className="text-inkMuted">UTR</span>
                <span className="font-mono text-[12px] font-semibold text-inkPrimary text-right">
                  {result.utr}
                </span>
              </div>
            )}
          </div>

          <div className="px-6 py-4 bg-subtle/40 border-t border-borderSubtle flex items-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="flex-1 h-11 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-[13px] font-semibold text-inkPrimary transition-all duration-150 active:scale-[0.98] cursor-pointer"
            >
              New Payout
            </button>
            <button
              type="button"
              onClick={() => navigate(PATHS.USER_DASHBOARD)}
              className="nyro-btn-shine btn-brand flex-1 h-11 rounded-xl text-white text-[13px] font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="nyro-animate-in nyro-delay-1 bg-surface border border-borderDefault rounded-2xl shadow-sm overflow-hidden"
        >
          {/* Clean Scan & Pay Header */}
          <div className="flex items-center justify-between gap-3 px-6 py-4 bg-subtle/60 border-b border-borderSubtle">
            <div className="flex items-center gap-3 min-w-0">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#0F1E3D] text-white shrink-0 shadow-xs">
                <ScanLine className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-inkPrimary leading-snug">
                  Scan &amp; Pay
                </h2>
                <p className="text-[12px] text-inkMuted truncate">
                  Instant transfer to any UPI ID
                </p>
              </div>
            </div>

            {isVpaValid && (
              <span className="nyro-pop-in inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold shrink-0">
                <Check className="w-3 h-3 stroke-[3]" />
                Valid
              </span>
            )}
          </div>

          {/* Form Body */}
          <div className="p-6 space-y-5">
            {/* Beneficiary Name */}
            <div className="nyro-animate-in nyro-delay-1">
              <label
                htmlFor="upi-payout-name"
                className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
              >
                Beneficiary Name
              </label>
              <div className="relative flex items-center transition-transform duration-150 focus-within:-translate-y-0.5">
                <User className="w-4 h-4 text-inkMuted absolute left-3.5 pointer-events-none" />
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
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-borderDefault bg-surface text-[13.5px] font-medium text-inkPrimary placeholder:text-inkMuted focus:border-[#2E489E] focus:ring-2 focus:ring-[#2E489E]/15 focus:outline-none transition-all"
                />
              </div>
            </div>

            {/* UPI ID */}
            <div className="nyro-animate-in nyro-delay-2">
              <label
                htmlFor="upi-payout-vpa"
                className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
              >
                UPI ID
              </label>
              <div className="relative flex items-center transition-transform duration-150 focus-within:-translate-y-0.5">
                <AtSign className="w-4 h-4 text-inkMuted absolute left-3.5 pointer-events-none" />
                <input
                  id="upi-payout-vpa"
                  type="text"
                  value={upiVpa}
                  onChange={(e) => {
                    setUpiVpa(e.target.value.trim())
                    setError('')
                  }}
                  placeholder="rohit.sharma@okaxis"
                  disabled={isSubmitting}
                  className={`w-full h-11 pl-10 pr-9 rounded-xl border bg-surface text-[13.5px] font-medium text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:ring-2 transition-all ${
                    isVpaValid
                      ? 'border-emerald-500/70 focus:border-emerald-600 focus:ring-emerald-500/15'
                      : 'border-borderDefault focus:border-[#2E489E] focus:ring-[#2E489E]/15'
                  }`}
                />
                {isVpaValid && (
                  <span className="nyro-pop-in absolute right-3 inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-600">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>
              <p className="text-[11.5px] text-inkMuted mt-1.5">
                Copy the recipient&apos;s UPI ID from GPay, PhonePe, or Paytm and paste it here.
              </p>
            </div>

            {/* Amount + Chips */}
            <div className="nyro-animate-in nyro-delay-3">
              <label
                htmlFor="upi-payout-amount"
                className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
              >
                Amount
              </label>
              <div className="flex items-stretch h-12 rounded-xl border border-borderDefault bg-surface overflow-hidden focus-within:border-[#2E489E] focus-within:ring-2 focus-within:ring-[#2E489E]/15 focus-within:-translate-y-0.5 transition-all duration-150">
                <span className="inline-flex items-center justify-center w-12 bg-subtle/80 border-r border-borderDefault text-[15px] font-bold text-[#0F1E3D] dark:text-white shrink-0">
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
                  className="flex-1 px-3.5 bg-transparent text-[16px] font-bold text-[#0F1E3D] dark:text-white placeholder:text-inkMuted placeholder:font-normal focus:outline-none tabular-nums"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                {QUICK_AMOUNTS.map((preset) => {
                  const isSelected = Number(amount) === preset
                  return (
                    <button
                      key={preset}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => {
                        setAmount(String(preset))
                        setError('')
                      }}
                      className={`h-7 px-3 rounded-lg text-[11.5px] font-semibold border transition-all duration-150 active:scale-95 cursor-pointer tabular-nums ${
                        isSelected
                          ? 'bg-[#2E489E] text-white border-[#2E489E]'
                          : 'bg-surface text-inkSecondary border-borderDefault hover:border-[#2E489E]/50 hover:text-[#2E489E]'
                      }`}
                    >
                      ₹{preset.toLocaleString('en-IN')}
                    </button>
                  )
                })}
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="nyro-pop-in text-[12px] font-semibold text-rose-600 dark:text-rose-400"
              >
                {error}
              </p>
            )}
          </div>

          {/* Action Footer */}
          <div className="px-6 py-4 bg-subtle/40 border-t border-borderSubtle space-y-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(PATHS.USER_DASHBOARD)}
                disabled={isSubmitting}
                className="h-11 px-5 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-[13px] font-semibold text-inkPrimary transition-all duration-150 active:scale-[0.98] disabled:opacity-50 cursor-pointer shrink-0"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="nyro-btn-shine btn-brand flex-1 h-11 inline-flex items-center justify-center gap-2 rounded-xl text-[13.5px] font-semibold shadow-sm shadow-[#2E489E]/20 transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Paying...</span>
                  </>
                ) : (
                  <span className="tabular-nums">
                    {hasValidAmount
                      ? `Pay ₹${numericAmount.toLocaleString('en-IN')}`
                      : 'Pay'}
                  </span>
                )}
              </button>
            </div>
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-inkMuted">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Double-check the UPI ID before initiating payment.</span>
            </div>
          </div>
        </form>
      )}
    </section>
  )
}