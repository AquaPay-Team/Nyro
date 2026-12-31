import { useCallback, useEffect, useState } from 'react'
import ErrorBoundary from '../../components/common/ErrorBoundary'
import { sanitizeErrorMessage } from '../../utils/errorHandler'
import { walletService } from '../../services/wallet/walletService'
import { transactionService } from '../../services/transactions/transactionService'
import AdminQrCard from './components/AdminQrCard'
import { readPaymentSlipFile } from './rupayLoadStore'

const SUPPORT_NUMBER = '7777978257'

const RECENT_STATUS_STYLES = {
  Success: {
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50',
    dot: 'bg-emerald-500',
    label: 'Credited',
  },
  Pending: {
    pill: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/50',
    dot: 'bg-amber-500',
    label: 'Pending',
  },
  Failed: {
    pill: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/50',
    dot: 'bg-rose-500',
    label: 'Failed',
  },
  Refunded: {
    pill: 'bg-blue-50 text-[#243C88] border-blue-200/80 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/50',
    dot: 'bg-[#243C88]',
    label: 'Refunded',
  },
}

export default function RupayUpiView({ onBackToDashboard, onShowToast }) {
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
  const [isDragging, setIsDragging] = useState(false)
  const [submittedRequest, setSubmittedRequest] = useState(null)
  const [recentRequests, setRecentRequests] = useState([])
  const [isLoadingRecent, setIsLoadingRecent] = useState(false)

  const loadRecentRequests = useCallback(async () => {
    setIsLoadingRecent(true)
    try {
      const res = await transactionService.listReports({
        reportType: 'rupay',
        page: 1,
        limit: 5,
      })
      setRecentRequests(Array.isArray(res?.items) ? res.items.slice(0, 5) : [])
    } catch {
      setRecentRequests([])
    } finally {
      setIsLoadingRecent(false)
    }
  }, [])

  useEffect(() => {
    loadRecentRequests()
  }, [loadRecentRequests])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormError('')
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const processSelectedFile = async (file) => {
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

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    await processSelectedFile(file)
  }

  const handleDrop = async (e) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer?.files?.[0]
    if (file) await processSelectedFile(file)
  }

  const handleCopySupport = () => {
    navigator.clipboard?.writeText(SUPPORT_NUMBER).catch(() => {})
    onShowToast?.('Support number copied')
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
        utr: cleanUtr,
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
      loadRecentRequests()
    } catch (err) {
      const msg = sanitizeErrorMessage(err, 'Failed to submit request. Please try again.')
      setFormError(msg)
      onShowToast?.(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const utrDigitCount = formData.utr.trim().length

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12.5px]">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="text-inkSecondary hover:text-brand font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <svg className="w-3.5 h-3.5 text-inkMuted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              <span>Dashboard</span>
            </button>
            <span className="text-inkMuted">·</span>
            <span className="font-semibold text-brand">Rupay UPI Load Request</span>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[24px] font-bold tracking-tight text-inkPrimary">Rupay UPI Load Request</h1>
            <button
              type="button"
              onClick={onBackToDashboard}
              className="text-xs font-medium px-3 py-1 rounded-full bg-surface hover:bg-subtle border border-borderDefault text-inkSecondary hover:text-inkPrimary transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              <span>Back to Overview</span>
            </button>
          </div>
        </div>

        {/* Support Card */}
        <button
          type="button"
          onClick={handleCopySupport}
          className="inline-flex items-center gap-3 px-3.5 py-2 rounded-xl bg-surface border border-borderDefault hover:border-brand/30 shadow-2xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <span className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-950/40 text-[#E6552B] flex items-center justify-center shrink-0">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
          </span>
          <div className="text-left leading-tight">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-inkMuted">Support</div>
            <div className="text-[13px] font-bold text-inkPrimary tabular-nums">{SUPPORT_NUMBER}</div>
          </div>
          <svg className="w-3.5 h-3.5 text-inkMuted ml-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        </button>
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
                <h2 className="text-[17px] font-bold text-inkPrimary">Request Wallet Load</h2>
                <p className="text-[12.5px] text-inkMuted mt-0.5">
                  Scan the QR code, complete your UPI payment, and submit the UTR with your transaction slip for verification.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Amount */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[12.5px] font-semibold text-inkPrimary">
                      Amount <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] font-medium text-inkMuted">
                      Min ₹100 · Max ₹1,00,000
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-inkMuted font-bold text-[16px]">₹</span>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      name="amount"
                      value={formData.amount}
                      onChange={handleChange}
                      placeholder="0.00"
                      required
                      className="w-full h-12 pl-9 pr-4 rounded-xl bg-subtle/70 border border-borderDefault text-[18px] font-bold text-inkPrimary tabular-nums placeholder:text-inkMuted/60 focus:outline-none focus:bg-surface focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15 transition-all"
                    />
                  </div>
                </div>

                {/* UTR Number */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[12.5px] font-semibold text-inkPrimary">
                      UTR Number <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] font-medium text-inkMuted tabular-nums">
                      {utrDigitCount} / 12 digits
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-inkMuted font-semibold text-[13px]">#</span>
                    <input
                      type="text"
                      name="utr"
                      value={formData.utr}
                      onChange={handleChange}
                      required
                      placeholder="12-digit Unique Transaction Reference"
                      className="w-full h-11 pl-8 pr-4 rounded-xl bg-subtle/70 border border-borderDefault text-[13.5px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:bg-surface focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15 transition-all"
                    />
                  </div>
                  <p className="text-[11px] text-inkMuted mt-1.5">
                    Find the 12-digit UPI Ref. No. / UTR inside your payment app receipt.
                  </p>
                </div>

                {/* Transaction Slip Screenshot Dropzone */}
                <div>
                  <label htmlFor="rupay-slip-file" className="block text-[12.5px] font-semibold text-inkPrimary mb-1.5">
                    Transaction Slip Screenshot <span className="text-rose-500">*</span>
                  </label>
                  <label
                    htmlFor="rupay-slip-file"
                    onDragOver={(e) => {
                      e.preventDefault()
                      setIsDragging(true)
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`w-full rounded-xl border-2 border-dashed py-3 px-4 flex items-center justify-center gap-3 cursor-pointer transition-colors ${
                      isDragging
                        ? 'border-[#243C88] bg-[#EEF2FF]/60 dark:bg-blue-950/30'
                        : 'border-borderDefault bg-subtle/40 hover:bg-subtle/80 hover:border-[#243C88]/50'
                    }`}
                  >
                    <input
                      id="rupay-slip-file"
                      type="file"
                      onChange={handleFileChange}
                      className="hidden"
                      accept="image/png,image/jpeg,image/webp,.pdf"
                    />
                    <span className="w-8 h-8 rounded-lg bg-surface border border-borderSubtle text-[#243C88] flex items-center justify-center shadow-2xs shrink-0">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                    </span>
                    <div className="text-left leading-tight">
                      <div className="text-[12.5px] text-inkSecondary">
                        <span className="font-bold text-inkPrimary">Click to upload</span> or drag &amp; drop
                      </div>
                      <div className="text-[11px] text-inkMuted">
                        PNG, JPG, WEBP or PDF up to 5MB
                      </div>
                    </div>
                  </label>

                  {formData.slipDataUrl && (
                    <div className="mt-3 flex items-center justify-between gap-3 p-2.5 rounded-xl border border-borderDefault bg-subtle/40">
                      <div className="flex items-center gap-3 min-w-0">
                        {formData.slipFile?.type === 'application/pdf' ||
                        /\.pdf$/i.test(formData.slipFileName || '') ? (
                          <div className="w-12 h-12 rounded-lg border border-borderDefault bg-rose-50 dark:bg-rose-950/30 flex items-center justify-center text-rose-600 dark:text-rose-300 shrink-0">
                            <span className="text-[11px] font-bold">PDF</span>
                          </div>
                        ) : (
                          <img
                            src={formData.slipDataUrl}
                            alt="Payment slip preview"
                            className="w-12 h-12 rounded-lg object-cover border border-borderDefault shrink-0"
                          />
                        )}
                        <div className="text-xs min-w-0">
                          <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                            Slip attached and ready for Admin verification
                          </p>
                          <p className="text-[11px] text-inkMuted truncate">
                            {formData.slipFileName}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => processSelectedFile(null)}
                        className="text-[11px] font-semibold text-rose-600 hover:underline px-2 shrink-0 cursor-pointer"
                      >
                        Remove
                      </button>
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

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={isSubmitting || !hasQr}
                    className="w-full h-11 rounded-xl text-[13.5px] font-bold text-white bg-[#1E3A8A] hover:bg-[#243C88] shadow-md shadow-blue-900/15 transition-all active:scale-[0.99] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    <span>{isSubmitting ? 'Submitting...' : 'Submit Request'}</span>
                    {!isSubmitting && (
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12h14M13 5l7 7-7 7" />
                      </svg>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </ErrorBoundary>
        </div>

        {/* Right Card: Official Live QR */}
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

      {/* Bottom Card: Recent Load Requests */}
      <div className="bg-surface border border-borderDefault rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between gap-3 border-b border-borderSubtle">
          <div>
            <h2 className="text-[15.5px] font-bold text-inkPrimary">Recent Load Requests</h2>
            <p className="text-[12px] text-inkMuted mt-0.5">
              Track the verification status of your recent UPI wallet deposits.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-subtle border border-borderSubtle text-[11px] font-semibold text-inkSecondary tabular-nums shrink-0">
            {recentRequests.length} {recentRequests.length === 1 ? 'Request' : 'Requests'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-subtle/50 border-b border-borderSubtle text-[10.5px] font-bold uppercase tracking-wider text-inkMuted">
                <th className="py-3 px-6">Request ID</th>
                <th className="py-3 px-4">Date &amp; Time</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">UTR</th>
                <th className="py-3 px-4">Slip</th>
                <th className="py-3 px-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderSubtle text-[12.5px]">
              {isLoadingRecent ? (
                <tr>
                  <td colSpan={6} className="py-8 px-6 text-center text-xs text-inkMuted">
                    Loading recent requests...
                  </td>
                </tr>
              ) : recentRequests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-6 text-center text-xs text-inkMuted">
                    No recent load requests found.
                  </td>
                </tr>
              ) : (
                recentRequests.map((req) => {
                  const st = RECENT_STATUS_STYLES[req.status] || RECENT_STATUS_STYLES.Pending
                  const slipFileLabel = req.slipUrl
                    ? decodeURIComponent(req.slipUrl.split('/').pop() || 'slip')
                    : ''
                  return (
                    <tr key={req.id || req.txnId} className="hover:bg-subtle/40 transition-colors">
                      <td className="py-3.5 px-6 font-bold text-[#243C88] dark:text-blue-300 font-mono text-[12px] whitespace-nowrap">
                        #{req.idNumber || req.txnId}
                      </td>
                      <td className="py-3.5 px-4 text-inkSecondary whitespace-nowrap tabular-nums">
                        {req.date} {req.time}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-inkPrimary whitespace-nowrap tabular-nums">
                        ₹{req.amount}
                      </td>
                      <td className="py-3.5 px-4 text-inkSecondary font-mono text-[12px] whitespace-nowrap">
                        {req.utr && req.utr !== 'NA' ? req.utr : '—'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {req.slipUrl ? (
                          <a
                            href={req.slipUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#243C88] dark:text-blue-300 hover:underline max-w-[180px] truncate"
                          >
                            <span className="truncate">{slipFileLabel}</span>
                          </a>
                        ) : (
                          <span className="text-[11.5px] text-inkMuted">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${st.pill}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          <span>{st.label}</span>
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
