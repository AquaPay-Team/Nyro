import { useEffect, useState } from 'react'

export default function RupayUpiModal({ isOpen, onClose, onSubmitEntry, onShowToast }) {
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

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    setFormError('')
    setFormData((prev) => ({ ...prev, slipFileName: file ? file.name : '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting) return
    if (formData.name.trim().length < 2) {
      setFormError('Please enter a valid account name.')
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
    setIsSubmitting(true)
    try {
      await onSubmitEntry?.({
        amount: amt.toFixed(2),
        product: `Rupay UPI Load (${formData.vendor})`,
      })
      onShowToast?.(`Rupay UPI Load Request of ₹${amt.toFixed(2)} submitted successfully!`)
      onClose?.()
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
            <span className="text-xs font-semibold text-brand">Rupay UPI Report</span>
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
          <div className="md:col-span-7 p-6 space-y-4">
            <h3 className="text-[16px] font-bold text-inkPrimary">Rupay UPI Load Request</h3>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[12px] font-semibold text-inkSecondary mb-1">Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Name"
                  className="w-full h-9.5 px-3 rounded-lg bg-subtle border border-borderDefault text-[13px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:bg-surface focus:border-brand focus:ring-1 focus:ring-brand/20"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-inkSecondary mb-1">Mobile Number</label>
                <input
                  type="tel"
                  name="mobile"
                  value={formData.mobile}
                  onChange={handleChange}
                  placeholder="10-digit mobile number"
                  maxLength={10}
                  className="w-full h-9.5 px-3 rounded-lg bg-subtle border border-borderDefault text-[13px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:bg-surface focus:border-brand focus:ring-1 focus:ring-brand/20"
                />
              </div>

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
                <label className="block text-[12px] font-semibold text-inkSecondary mb-1.5">
                  QR Vendor <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {vendors.map((vendor) => {
                    const isSelected = formData.vendor === vendor
                    return (
                      <button
                        key={vendor}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, vendor }))}
                        className={`h-9 rounded-lg text-xs font-semibold border flex items-center justify-center transition-all duration-200 cursor-pointer ${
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
                <label className="block text-[12px] font-semibold text-inkSecondary mb-1">Slip (Required)</label>
                <div className="flex items-center gap-2">
                  <label className="px-3 py-1.5 rounded-lg bg-subtle border border-borderDefault text-xs font-semibold text-inkPrimary hover:bg-surface hover:border-slate-300 cursor-pointer shadow-2xs transition-colors">
                    Choose File
                    <input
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
                  Submit Request
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Scan & Pay QR Card (Exact match to uploaded image) */}
          <div className="md:col-span-5 bg-gradient-to-b from-[#111c2e] to-[#0a1220] p-6 flex flex-col justify-between text-white">
            <div>
              {/* Header Badge */}
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <span className="text-sm font-extrabold tracking-wider text-white flex items-center gap-1">
                  BHIM <span className="text-emerald-400">UPI</span>
                </span>
                <span className="text-[11px] font-semibold text-white/70 tracking-wide uppercase">
                  Accepted Here
                </span>
              </div>

              {/* QR Container */}
              <div className="mt-5 bg-white text-slate-900 rounded-2xl p-5 shadow-lg text-center">
                <h4 className="text-[15px] font-extrabold text-slate-800">Scan and Pay</h4>
                <p className="text-[13px] font-bold text-slate-900 mt-1 uppercase">
                  VD CHAMPION PRIVATE LIMITED
                </p>
                <p className="text-[12.5px] font-semibold text-blue-600 mt-0.5">
                  9725509355@timecosmos
                </p>

                {/* QR Code SVG Visual */}
                <div className="my-4 flex justify-center">
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200 shadow-xs inline-block">
                    <svg className="w-40 h-40" viewBox="0 0 100 100" fill="currentColor">
                      {/* Top-Left Position Detection Pattern */}
                      <rect x="5" y="5" width="28" height="28" fill="#0F1E3D" rx="4" />
                      <rect x="10" y="10" width="18" height="18" fill="white" rx="2" />
                      <rect x="14" y="14" width="10" height="10" fill="#0F1E3D" rx="1.5" />

                      {/* Top-Right Position Detection Pattern */}
                      <rect x="67" y="5" width="28" height="28" fill="#0F1E3D" rx="4" />
                      <rect x="72" y="10" width="18" height="18" fill="white" rx="2" />
                      <rect x="76" y="14" width="10" height="10" fill="#0F1E3D" rx="1.5" />

                      {/* Bottom-Left Position Detection Pattern */}
                      <rect x="5" y="67" width="28" height="28" fill="#0F1E3D" rx="4" />
                      <rect x="10" y="72" width="18" height="18" fill="white" rx="2" />
                      <rect x="14" y="76" width="10" height="10" fill="#0F1E3D" rx="1.5" />

                      {/* Data Pattern Modules */}
                      <rect x="38" y="8" width="5" height="5" fill="#0F1E3D" />
                      <rect x="48" y="8" width="5" height="5" fill="#0F1E3D" />
                      <rect x="58" y="8" width="5" height="5" fill="#0F1E3D" />

                      <rect x="8" y="38" width="5" height="5" fill="#0F1E3D" />
                      <rect x="18" y="38" width="5" height="5" fill="#0F1E3D" />
                      <rect x="28" y="38" width="5" height="5" fill="#0F1E3D" />

                      <rect x="38" y="38" width="24" height="24" fill="#059669" rx="3" />
                      <rect x="42" y="42" width="16" height="16" fill="white" rx="2" />
                      <path d="M47 50h6M50 47v6" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" />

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

                <p className="text-[12px] font-bold text-slate-700">
                  Scan & Pay with any BHIM UPI App
                </p>

                {/* App Brand Badges */}
                <div className="flex items-center justify-center gap-2 mt-3 pt-3 border-t border-slate-100 flex-wrap">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">PhonePe</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">GPay</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">Paytm</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">WhatsApp</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200">BHIM</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
