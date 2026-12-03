import { useState } from 'react'
import ErrorBoundary from '../../components/common/ErrorBoundary'
import { sanitizeErrorMessage } from '../../utils/errorHandler'
import { walletService } from '../../services/wallet/walletService'

export default function RupayUpiView({ onBackToDashboard, onSubmitEntry, onShowToast }) {
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    amount: '',
    utr: '',
    vendor: 'VD',
    slipFileName: '',
  })
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const vendors = ['VD', 'Arthsetu', 'TRINETRA', 'DD INFO', 'BHAVYA']

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormError('')
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    setFormError('')
    setFormData((prev) => ({ ...prev, slipFileName: file ? file.name : '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting) return
    if (formData.name.trim().length < 2) {
      setFormError('Please enter a valid account/depositor name.')
      return
    }
    if (!/^\d{10}$/.test(formData.mobile.trim())) {
      setFormError('Please enter a valid 10-digit mobile number.')
      return
    }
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
      setFormError('Please upload the payment slip receipt.')
      return
    }

    setFormError('')
    setIsSubmitting(true)
    try {
      await walletService.submitRupayLoad(formData)
      await onSubmitEntry?.({
        amount: amt.toFixed(2),
        product: `Rupay UPI Load (${formData.vendor})`,
      })
      onShowToast?.(`Rupay UPI Load Request of ₹${amt.toFixed(2)} submitted successfully!`)
      setFormData({
        name: '',
        mobile: '',
        amount: '',
        utr: '',
        vendor: 'VD',
        slipFileName: '',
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
      {/* Page Header matching image media_1795697686318_3909acb8.jpg */}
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
            <span className="font-semibold text-brand">Rupay Upi Report</span>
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

        {/* Support Phone Contact */}
        <div className="flex items-center gap-1.5 text-[12.5px] text-inkSecondary">
          <svg className="w-3.5 h-3.5 text-[#E6552B] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
          <span>
            Support- <strong className="font-semibold text-inkPrimary tabular-nums">7777978257</strong>
          </span>
        </div>
      </div>

      {/* 2-Card Layout matching media_1795697686318_3909acb8.jpg */}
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
            <p className="text-[12.5px] text-inkMuted mt-0.5">Submit transaction details after scanning the QR code</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[12.5px] font-semibold text-inkSecondary mb-1.5">Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Name"
                className="w-full h-10 px-3.5 rounded-lg bg-subtle border border-borderDefault text-[13.5px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:bg-surface focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-semibold text-inkSecondary mb-1.5">Mobile Number</label>
              <input
                type="tel"
                name="mobile"
                value={formData.mobile}
                onChange={handleChange}
                placeholder="10-digit mobile number"
                maxLength={10}
                className="w-full h-10 px-3.5 rounded-lg bg-subtle border border-borderDefault text-[13.5px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:bg-surface focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
              />
            </div>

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
                placeholder="Unique Transaction Reference"
                className="w-full h-10 px-3.5 rounded-lg bg-subtle border border-borderDefault text-[13.5px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:bg-surface focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-semibold text-inkSecondary mb-1.5">
                QR Vendor <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {vendors.map((vendor) => {
                  const isSelected = formData.vendor === vendor
                  return (
                    <button
                      key={vendor}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, vendor }))}
                      className={`h-10 rounded-lg text-xs font-bold border flex items-center justify-center transition-all duration-200 cursor-pointer ${
                        isSelected
                          ? 'bg-surface text-inkPrimary border-slate-400 dark:border-slate-500 font-bold shadow-xs'
                          : 'bg-subtle text-inkSecondary border-borderDefault hover:bg-surface hover:text-inkPrimary hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-xs'
                      }`}
                    >
                      {vendor}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label htmlFor="rupay-slip-file" className="block text-[12.5px] font-semibold text-inkSecondary mb-1.5">
                Slip (Required)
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
            </div>

            {formError && (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {formError}
              </p>
            )}

            <div className="pt-3">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 rounded-xl text-[13.5px] font-bold text-white bg-[#2E489E] hover:bg-[#243C88] shadow-md shadow-blue-900/10 hover:shadow-blue-900/20 transition-all active:scale-[0.99] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </form>
        </div>
      </ErrorBoundary>
    </div>

    {/* Right Card: Scan and Pay QR Card (Exact match to uploaded image) */}
    <div className="lg:col-span-5">
      <ErrorBoundary
        name="RupayQrBoundary"
        fallback={
          <div className="p-6 bg-surface border border-borderDefault rounded-2xl text-center text-xs text-inkMuted">
            QR code payment rail is temporarily unavailable.
          </div>
        }
      >
        <div className="bg-gradient-to-b from-[#111c2e] via-[#0d1626] to-[#070d18] p-6 sm:p-7 rounded-2xl shadow-xl text-white border border-slate-800">
          <div>
            {/* Header Badge */}
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <span className="text-base font-black tracking-wider text-white flex items-center gap-1.5">
                BHIM <span className="text-emerald-400 font-extrabold">UPI</span>
              </span>
              <span className="text-[11px] font-bold text-white/70 tracking-wider uppercase">
                Accepted Here
              </span>
            </div>

            {/* White QR Plate */}
            <div className="mt-5 bg-white text-slate-900 rounded-2xl p-5 sm:p-6 shadow-2xl text-center">
              <h3 className="text-[16px] font-black text-slate-800">Scan and Pay</h3>
              <p className="text-[14px] font-bold text-slate-900 mt-1 uppercase tracking-tight">
                VD CHAMPION PRIVATE LIMITED
              </p>
              <p className="text-[13px] font-bold text-blue-600 mt-0.5">
                9725509355@timecosmos
              </p>

              {/* High-Contrast QR Code */}
              <div className="my-5 flex justify-center">
                <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-sm inline-block">
                  <svg className="w-44 h-44 sm:w-48 sm:h-48" viewBox="0 0 100 100" fill="currentColor">
                    {/* Top-Left Corner Detection Pattern */}
                    <rect x="5" y="5" width="28" height="28" fill="#0F1E3D" rx="4" />
                    <rect x="10" y="10" width="18" height="18" fill="white" rx="2" />
                    <rect x="14" y="14" width="10" height="10" fill="#0F1E3D" rx="1.5" />

                    {/* Top-Right Corner Detection Pattern */}
                    <rect x="67" y="5" width="28" height="28" fill="#0F1E3D" rx="4" />
                    <rect x="72" y="10" width="18" height="18" fill="white" rx="2" />
                    <rect x="76" y="14" width="10" height="10" fill="#0F1E3D" rx="1.5" />

                    {/* Bottom-Left Corner Detection Pattern */}
                    <rect x="5" y="67" width="28" height="28" fill="#0F1E3D" rx="4" />
                    <rect x="10" y="72" width="18" height="18" fill="white" rx="2" />
                    <rect x="14" y="76" width="10" height="10" fill="#0F1E3D" rx="1.5" />

                    {/* Alignment and Timing modules */}
                    <rect x="38" y="8" width="5" height="5" fill="#0F1E3D" />
                    <rect x="48" y="8" width="5" height="5" fill="#0F1E3D" />
                    <rect x="58" y="8" width="5" height="5" fill="#0F1E3D" />

                    <rect x="8" y="38" width="5" height="5" fill="#0F1E3D" />
                    <rect x="18" y="38" width="5" height="5" fill="#0F1E3D" />
                    <rect x="28" y="38" width="5" height="5" fill="#0F1E3D" />

                    {/* Central Brand Badge */}
                    <rect x="38" y="38" width="24" height="24" fill="#059669" rx="3" />
                    <rect x="42" y="42" width="16" height="16" fill="white" rx="2" />
                    <path d="M47 50h6M50 47v6" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" />

                    {/* Dense Data Matrix Points */}
                    <rect x="67" y="38" width="6" height="6" fill="#0F1E3D" />
                    <rect x="78" y="38" width="6" height="6" fill="#0F1E3D" />
                    <rect x="89" y="38" width="6" height="6" fill="#0F1E3D" />

                    <rect x="38" y="67" width="6" height="6" fill="#0F1E3D" />
                    <rect x="48" y="67" width="6" height="6" fill="#0F1E3D" />
                    <rect x="58" y="67" width="6" height="6" fill="#0F1E3D" />
                    <rect x="67" y="67" width="6" height="6" fill="#0F1E3D" />
                    <rect x="78" y="67" width="6" height="6" fill="#0F1E3D" />

                    <rect x="38" y="78" width="6" height="6" fill="#0F1E3D" />
                    <rect x="58" y="78" width="6" height="6" fill="#0F1E3D" />
                    <rect x="67" y="78" width="6" height="6" fill="#0F1E3D" />
                    <rect x="89" y="78" width="6" height="6" fill="#0F1E3D" />

                    <rect x="48" y="89" width="6" height="6" fill="#0F1E3D" />
                    <rect x="67" y="89" width="6" height="6" fill="#0F1E3D" />
                    <rect x="78" y="89" width="6" height="6" fill="#0F1E3D" />
                  </svg>
                </div>
              </div>

              <p className="text-[12.5px] font-bold text-slate-800">
                Scan & Pay with any BHIM UPI App
              </p>

              {/* Supported UPI Apps Badges */}
              <div className="flex items-center justify-center gap-1.5 mt-3 pt-3 border-t border-slate-100 flex-wrap">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">PhonePe</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">Google Pay</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">Paytm</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">WhatsApp</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200">BHIM</span>
              </div>
            </div>
          </div>
        </div>
      </ErrorBoundary>
    </div>
      </div>
    </div>
  )
}
