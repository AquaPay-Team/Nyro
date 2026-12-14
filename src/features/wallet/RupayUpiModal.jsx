import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '../../core/auth/AuthProvider'
import { tokenStorage } from '../../core/http/apiClient'
import { walletService } from '../../services/wallet/walletService'
import { sanitizeErrorMessage } from '../../utils/errorHandler'
import AdminQrCard from './components/AdminQrCard'
import { readPaymentSlipFile } from './rupayLoadStore'

export default function RupayUpiModal({ isOpen, onClose, onShowToast }) {
  const authContext = useContext(AuthContext)
  const activeUser = authContext?.user || tokenStorage.getUser()

  const [formData, setFormData] = useState({
    amount: '',
    utr: '',
    slipFileName: '',
    slipDataUrl: '',
  })
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!isOpen) return undefined
    const handleEsc = (e) => {
      if (e.key === 'Escape' && !isSubmitting) onClose?.()
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [isOpen, isSubmitting, onClose])

  if (!isOpen) return null

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormError('')
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    setFormError('')
    if (!file) {
      setFormData((prev) => ({ ...prev, slipFileName: '', slipDataUrl: '' }))
      return
    }
    try {
      const { slipFileName, slipDataUrl } = await readPaymentSlipFile(file)
      setFormData((prev) => ({ ...prev, slipFileName, slipDataUrl }))
    } catch (err) {
      setFormError(err?.message || 'Unable to load payment slip image.')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting) return
    const amt = parseFloat(formData.amount)
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormError('Please enter a valid positive amount.')
      onShowToast?.('Please enter a valid amount')
      return
    }
    if (formData.utr.trim().length < 6) {
      setFormError('Please enter a valid UTR reference (minimum 6 characters).')
      return
    }
    if (!formData.slipFileName) {
      setFormError('Please upload the payment slip screenshot.')
      return
    }
    setIsSubmitting(true)
    try {
      await walletService.submitRupayLoad({
        amount: amt.toFixed(2),
        utr: formData.utr.trim(),
        slipFileName: formData.slipFileName,
        slipDataUrl: formData.slipDataUrl,
        user: activeUser,
      })
      onShowToast?.(
        `Rupay UPI Load Request of ₹${amt.toFixed(2)} submitted for Admin verification. Main wallet will update once approved.`,
      )
      setFormData({ amount: '', utr: '', slipFileName: '', slipDataUrl: '' })
      onClose?.()
    } catch (err) {
      const msg = sanitizeErrorMessage(err, 'Failed to submit request. Please try again.')
      setFormError(msg)
      onShowToast?.(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-[3px] p-3 sm:p-5 overflow-y-auto"
      onClick={() => !isSubmitting && onClose?.()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rupay-upi-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-surface border border-borderDefault rounded-2xl max-w-4xl w-full shadow-2xl overflow-hidden my-auto animate-fade-in"
      >
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-borderSubtle flex items-center justify-between bg-subtle/50">
          <div className="flex items-center gap-2">
            <h2 id="rupay-upi-modal-title" className="text-[17px] font-bold text-inkPrimary">
              Rupay UPI Load Request
            </h2>
            <span className="text-inkMuted text-xs">·</span>
            <span className="text-xs font-semibold text-brand">Admin Manual Verification</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-inkSecondary">
              <svg className="w-3.5 h-3.5 text-[#E6552B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              <span>Support- <strong className="font-semibold text-inkPrimary tabular-nums">7777978257</strong></span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="text-inkMuted hover:text-inkPrimary p-1.5 rounded-lg hover:bg-subtle transition-colors cursor-pointer"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* 2-Column Content */}
        <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-borderSubtle">
          {/* Left Column: Form */}
          <div className="md:col-span-6 p-6 space-y-4">
            <div>
              <h3 className="text-[16px] font-bold text-inkPrimary">Rupay UPI Load Request</h3>
              <p className="text-xs text-inkMuted mt-0.5">
                Scan Admin QR, pay the amount, and upload your transaction slip screenshot. Amount will be added to your Main Wallet after Admin verification.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[12px] font-semibold text-inkSecondary mb-1">Amount</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-inkMuted font-semibold text-sm">₹</span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    name="amount"
                    value={formData.amount}
                    onChange={handleChange}
                    placeholder="0.00"
                    required
                    className="w-full h-9.5 pl-8 pr-3 rounded-lg bg-subtle border border-borderDefault text-[13px] font-bold text-inkPrimary tabular-nums focus:outline-none focus:bg-surface focus:border-brand focus:ring-1 focus:ring-brand/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-inkSecondary mb-1">UTR</label>
                <input
                  type="text"
                  name="utr"
                  value={formData.utr}
                  onChange={handleChange}
                  placeholder="Unique Transaction Reference"
                  className="w-full h-9.5 px-3 rounded-lg bg-subtle border border-borderDefault text-[13px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:bg-surface focus:border-brand focus:ring-1 focus:ring-brand/20"
                />
              </div>

              <div>
                <label htmlFor="rupay-modal-slip" className="block text-[12px] font-semibold text-inkSecondary mb-1">
                  Transaction Slip Screenshot (Required)
                </label>
                <div className="flex items-center gap-2">
                  <label className="px-3 py-1.5 rounded-lg bg-subtle border border-borderDefault text-xs font-semibold text-inkPrimary hover:bg-surface hover:border-slate-300 cursor-pointer shadow-2xs transition-colors">
                    Choose File
                    <input
                      id="rupay-modal-slip"
                      type="file"
                      onChange={handleFileChange}
                      className="hidden"
                      accept="image/png,image/jpeg,image/webp,.pdf"
                    />
                  </label>
                  <span className="text-xs text-inkMuted truncate max-w-[200px]">
                    {formData.slipFileName || 'No file chosen'}
                  </span>
                </div>
                {formData.slipDataUrl && (
                  <div className="mt-2 inline-flex items-center gap-2 p-1.5 rounded-lg border border-borderDefault bg-subtle/40">
                    <img
                      src={formData.slipDataUrl}
                      alt="Uploaded payment slip preview"
                      className="w-12 h-12 rounded object-cover border border-borderDefault"
                    />
                    <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 pr-2">
                      Screenshot attached
                    </span>
                  </div>
                )}
              </div>

              {formError && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {formError}
                </p>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-10 rounded-lg text-xs font-bold text-white bg-[#2E489E] hover:bg-[#243C88] shadow-sm hover:shadow-md transition-all active:scale-[0.99] cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Admin Scan & Pay QR Card */}
          <div className="md:col-span-6 bg-gradient-to-b from-[#111c2e] to-[#0a1220] p-6 flex flex-col justify-between text-white">
            <AdminQrCard compact />
          </div>
        </div>
      </div>
    </div>
  )
}
