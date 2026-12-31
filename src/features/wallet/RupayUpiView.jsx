import { useState } from 'react'
import ErrorBoundary from '../../components/common/ErrorBoundary'
import { sanitizeErrorMessage } from '../../utils/errorHandler'
import { walletService } from '../../services/wallet/walletService'
import AdminQrCard from './components/AdminQrCard'
import { readPaymentSlipFile } from './rupayLoadStore'

export default function RupayUpiView({ onBackToDashboard, onSubmitEntry, onShowToast }) {
  const [formData, setFormData] = useState({
    amount: '',
    utr: '',
    slipFile: null,
    slipFileName: '',
    slipDataUrl: '',
  })
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [hasQr, setHasQr] = useState(false)
  const [submittedRequest, setSubmittedRequest] = useState(null)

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
      setFormData((prev) => ({ ...prev, slipFile: null, slipFileName: '', slipDataUrl: '' }))
      return
    }
    try {
      const { slipFileName, slipDataUrl } = await readPaymentSlipFile(file)
      setFormData((prev) => ({ ...prev, slipFile: file, slipFileName, slipDataUrl }))
    } catch (err) {
      setFormError(err?.message || 'Unable to load payment slip screenshot.')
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
    const cleanUtr = formData.utr.trim()
    if (!/^[A-Za-z0-9]{6,32}$/.test(cleanUtr)) {
      setFormError('Please enter a valid UTR reference (6–32 letters or numbers).')
      return
    }
    if (!formData.slipFileName) {
      setFormError('Please upload the payment slip screenshot.')
      return
    }

    setFormError('')
    setSubmittedRequest(null)
    setIsSubmitting(true)
    try {
      const res = await walletService.submitRupayLoad({
        amount: amt.toFixed(2),
        utr: formData.utr.trim(),
        slipFile: formData.slipFile,
        slipFileName: formData.slipFileName,
      })
      setSubmittedRequest({
        txnid: res?.txnid || res?.request_id || '—',
        orderId: res?.order_id || '',
        amount: res?.amount ?? amt.toFixed(2),
        status: res?.status || 'pending',
      })
      onShowToast?.(
        `Rupay UPI Load Request of ₹${amt.toFixed(2)} submitted for Admin verification. Main wallet updates after approval.`,
      )
      setFormData({
        amount: '',
        utr: '',
        slipFile: null,
        slipFileName: '',
        slipDataUrl: '',
      })
    } catch (err) {
      const msg = sanitizeErrorMessage(err, 'Failed to submit request. Please try again.')
      setFormError(msg)
      onShowToast?.(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="space-y-1">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px]">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="text-inkSecondary hover:text-brand font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4 text-brand shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              <span>Dashboard</span>
            </button>
            <span className="text-inkMuted">·</span>
            <span className="font-semibold text-brand">Rupay UPI Load Request</span>
          </nav>
          <div className="flex items-center gap-3">
            <h1 className="text-[24px] font-bold tracking-tight text-inkPrimary">Rupay UPI Load Request</h1>
            <button
              type="button"
              onClick={onBackToDashboard}
              className="text-xs px-2.5 py-1 rounded-md bg-subtle hover:bg-surface border border-borderDefault text-inkSecondary hover:text-inkPrimary transition-colors flex items-center gap-1 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              <span>Back to Overview</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[12.5px] text-inkSecondary">
          <svg className="w-3.5 h-3.5 text-[#E6552B] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
          <span>
            Support- <strong className="font-semibold text-inkPrimary tabular-nums">7777978257</strong>
          </span>
        </div>
      </div>

      {/* 2-Card Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Card: Form */}
        <div className="lg:col-span-7">
          <ErrorBoundary
            name="RupayFormBoundary"
            fallback={
              <div className="bg-surface border border-borderDefault rounded-2xl p-6 text-center text-xs text-inkMuted">
                Rupay form is temporarily unavailable.
              </div>
            }
          >
            <div className="bg-surface border border-borderDefault rounded-2xl p-6 sm:p-7 shadow-sm space-y-5">
              <div className="border-b border-borderSubtle pb-4">
                <h2 className="text-[17px] font-bold text-inkPrimary">Rupay UPI Load Request</h2>
                <p className="text-[12.5px] text-inkMuted mt-0.5">
                  Scan Admin&apos;s QR code, pay the amount, and upload your transaction slip screenshot. Admin will verify and credit your Main Wallet.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-[12.5px] font-semibold text-inkSecondary mb-1.5">Amount</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-inkMuted font-bold text-sm">₹</span>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      name="amount"
                      value={formData.amount}
                      onChange={handleChange}
                      placeholder="0.00"
                      required
                      className="w-full h-10 pl-8 pr-3.5 rounded-lg bg-subtle border border-borderDefault text-[14px] font-bold text-inkPrimary tabular-nums focus:outline-none focus:bg-surface focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12.5px] font-semibold text-inkSecondary mb-1.5">UTR</label>
                  <input
                    type="text"
                    name="utr"
                    value={formData.utr}
                    onChange={handleChange}
                    required
                    placeholder="Unique Transaction Reference"
                    className="w-full h-10 px-3.5 rounded-lg bg-subtle border border-borderDefault text-[13.5px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:bg-surface focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
                  />
                </div>

                <div>
                  <label htmlFor="rupay-slip-file" className="block text-[12.5px] font-semibold text-inkSecondary mb-1.5">
                    Transaction Slip Screenshot (Required)
                  </label>
                  <div className="flex items-center gap-3">
                    <label className="px-3.5 py-2 rounded-lg bg-subtle border border-borderDefault text-xs font-semibold text-inkPrimary hover:bg-surface hover:border-slate-300 cursor-pointer shadow-2xs transition-colors">
                      Choose File
                      <input
                        id="rupay-slip-file"
                        type="file"
                        onChange={handleFileChange}
                        className="hidden"
                        accept="image/png,image/jpeg,image/webp,.pdf"
                      />
                    </label>
                    <span className="text-xs text-inkMuted truncate max-w-[240px]">
                      {formData.slipFileName || 'No file chosen'}
                    </span>
                  </div>

                  {formData.slipDataUrl && (
                    <div className="mt-3 inline-flex items-center gap-3 p-2 rounded-xl border border-borderDefault bg-subtle/40">
                      {formData.slipFile?.type === 'application/pdf' ||
                      /\.pdf$/i.test(formData.slipFileName || '') ? (
                        <div className="w-16 h-16 rounded-lg border border-borderDefault bg-rose-50 dark:bg-rose-950/30 flex flex-col items-center justify-center text-rose-600 dark:text-rose-300 shrink-0">
                          <span className="text-[11px] font-bold">PDF</span>
                        </div>
                      ) : (
                        <img
                          src={formData.slipDataUrl}
                          alt="Payment slip preview"
                          className="w-16 h-16 rounded-lg object-cover border border-borderDefault"
                        />
                      )}
                      <div className="text-xs pr-2">
                        <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                          Slip attached and ready for Admin verification
                        </p>
                        <p className="text-[11px] text-inkMuted truncate max-w-[200px]">
                          {formData.slipFileName}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {formError}
                  </p>
                )}

                {submittedRequest && (
                  <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-emerald-800 dark:text-emerald-200">
                        Request Submitted — Waiting for Admin Approval
                      </span>
                      <button
                        type="button"
                        onClick={() => setSubmittedRequest(null)}
                        className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11.5px] text-inkPrimary pt-1">
                      <div>
                        <span className="text-inkSecondary">Amount: </span>
                        <strong className="tabular-nums">₹{submittedRequest.amount}</strong>
                      </div>
                      <div>
                        <span className="text-inkSecondary">Status: </span>
                        <span className="font-semibold capitalize text-amber-700 dark:text-amber-300">
                          {submittedRequest.status}
                        </span>
                      </div>
                      <div className="col-span-2 truncate">
                        <span className="text-inkSecondary">TXN ID: </span>
                        <span className="font-mono">{submittedRequest.txnid}</span>
                      </div>
                      {submittedRequest.orderId && (
                        <div className="col-span-2 truncate">
                          <span className="text-inkSecondary">Order ID: </span>
                          <span className="font-mono">{submittedRequest.orderId}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="pt-3">
                  <button
                    type="submit"
                    disabled={isSubmitting || !hasQr}
                    className="w-full h-11 rounded-xl text-[13.5px] font-bold text-white bg-[#2E489E] hover:bg-[#243C88] shadow-md shadow-blue-900/10 hover:shadow-blue-900/20 transition-all active:scale-[0.99] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit Request'}
                  </button>
                </div>
              </form>
            </div>
          </ErrorBoundary>
        </div>

        {/* Right Card: Admin Scan and Pay QR Card */}
        <div className="lg:col-span-5">
          <ErrorBoundary
            name="RupayQrBoundary"
            fallback={
              <div className="p-6 bg-surface border border-borderDefault rounded-2xl text-center text-xs text-inkMuted">
                QR code payment rail is temporarily unavailable.
              </div>
            }
          >
            <AdminQrCard onStatusChange={setHasQr} />
          </ErrorBoundary>
        </div>
      </div>
    </div>
  )
}
