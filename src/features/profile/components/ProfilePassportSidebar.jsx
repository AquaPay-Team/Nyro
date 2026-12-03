import React from 'react'

export default function ProfilePassportSidebar({
  formData,
  profileImage,
  showAadhaar,
  onToggleAadhaar,
  onCopy,
}) {
  const formatAadhaar = (val) => {
    if (!val) return ''
    const clean = val.replace(/\s+/g, '')
    if (showAadhaar) {
      return clean.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3')
    }
    return `•••• •••• ${clean.slice(-4)}`
  }

  return (
    <div className="lg:col-span-4 p-6 bg-subtle/40 flex flex-col justify-between space-y-6">
      <div className="space-y-5">
        {/* Profile Hero Card */}
        <div className="bg-surface border border-borderDefault rounded-xl p-4.5 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#0F1E3D] via-[#2E489E] to-[#E6552B]"></div>

          <div className="flex items-start gap-3.5 mt-1">
            {/* Avatar with Status Ring */}
            <div className="relative shrink-0">
              {profileImage ? (
                <img
                  src={profileImage}
                  alt={formData.fullName}
                  className="w-13 h-13 rounded-full object-cover ring-2 ring-brand/30 shadow-xs"
                />
              ) : (
                <div className="w-13 h-13 rounded-full bg-gradient-to-br from-[#0F1E3D] to-[#2E489E] flex items-center justify-center text-white text-base font-bold shadow-xs">
                  {String(formData?.fullName || 'NY').trim().slice(0, 2).toUpperCase()}
                </div>
              )}
              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-surface"></span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-[15px] font-bold text-inkPrimary truncate">
                  {formData.fullName}
                </h3>
                <svg className="w-4 h-4 text-emerald-500 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                  <path fillRule="evenodd" d="M8.603 3.799A4.49 4.49 0 0112 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 013.498 1.307 4.491 4.491 0 011.307 3.497A4.49 4.49 0 0121.75 12a4.49 4.49 0 01-1.549 3.397 4.491 4.491 0 01-1.307 3.497 4.491 4.491 0 01-3.497 1.307A4.49 4.49 0 0112 21.75a4.49 4.49 0 01-3.397-1.549 4.49 4.49 0 01-3.498-1.306 4.491 4.491 0 01-1.307-3.498A4.49 4.49 0 012.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 011.307-3.497 4.49 4.49 0 013.497-1.307zm7.007 6.387a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
                </svg>
              </div>

              <p className="text-[12px] text-inkMuted truncate mt-0.5">{formData.email}</p>

              <div className="flex items-center gap-1.5 mt-2">
                <span className="text-[11px] font-semibold text-brand px-2 py-0.5 rounded bg-brandTint border border-brand/20">
                  Retailer
                </span>
                <span className="text-[11px] font-mono text-inkMuted">ID #132</span>
              </div>
            </div>
          </div>
        </div>

        {/* Group 1: Business Entity */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-inkMuted px-1">
            Business Entity
          </span>

          <div className="bg-surface border border-borderDefault rounded-xl p-3.5 space-y-3 shadow-xs">
            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-inkMuted">Store Name</p>
                <p className="text-[13px] font-bold text-inkPrimary truncate">{formData.shopName}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 pt-2 border-t border-borderSubtle">
              <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-inkMuted">Registered Address</p>
                <p className="text-[12px] font-medium text-inkPrimary leading-snug">
                  {formData.address}, {formData.city}, {formData.state} - {formData.pincode}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Group 2: Government Verified KYC Documents */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-inkMuted">
              KYC & Compliance
            </span>
            <span className="text-[10.5px] font-semibold text-emerald-600 flex items-center gap-1">
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              100% Complete
            </span>
          </div>

          <div className="bg-surface border border-borderDefault rounded-xl p-3.5 space-y-2.5 shadow-xs">
            {/* PAN Card Row */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-inkMuted">PAN Card</span>
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Verified
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-xs font-mono font-bold text-inkPrimary tracking-wide">
                  {formData.panNumber}
                </span>
                <button
                  type="button"
                  onClick={() => onCopy?.(formData.panNumber, 'PAN')}
                  title="Copy PAN"
                  className="p-1 text-inkMuted hover:text-inkPrimary rounded hover:bg-subtle cursor-pointer"
                >
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Aadhaar Row */}
            <div className="flex items-center justify-between pt-2 border-t border-borderSubtle">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-inkMuted">Aadhaar Card</span>
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Linked
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-xs font-mono font-medium text-inkPrimary tracking-wider">
                  {formatAadhaar(formData.aadhaarNumber)}
                </span>
                <button
                  type="button"
                  onClick={onToggleAadhaar}
                  title={showAadhaar ? 'Mask Aadhaar' : 'Show Aadhaar'}
                  className="p-1 text-inkMuted hover:text-inkPrimary rounded hover:bg-subtle cursor-pointer"
                >
                  {showAadhaar ? (
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Contact & Tier Info */}
      <div className="p-3 rounded-xl bg-surface border border-borderDefault text-[11.5px] space-y-1.5 shadow-2xs">
        <div className="flex items-center justify-between text-inkMuted">
          <span>Daily Load Limit</span>
          <span className="font-bold text-inkPrimary tabular-nums">₹10,00,000.00</span>
        </div>
        <div className="flex items-center justify-between text-inkMuted">
          <span>Direct Contact</span>
          <span className="font-semibold text-brand tabular-nums">(+91) {formData.phone}</span>
        </div>
      </div>
    </div>
  )
}
