import { useState, useRef } from 'react'

export default function ProfileModal({ isOpen, onClose, onSave, onShowToast }) {
  const [activeTab, setActiveTab] = useState('edit') // 'edit' | 'password'
  const [profileImage, setProfileImage] = useState(null)
  const [showAadhaar, setShowAadhaar] = useState(false)
  const fileInputRef = useRef(null)

  // Editable profile form state
  const [formData, setFormData] = useState({
    fullName: 'Karan Gehlot',
    email: 'KaranGehlot2002@gmail.com',
    phone: '9104202120',
    dob: '15/08/1998',
    address: 'dss',
    shopName: 'Karanartist',
    panNumber: 'COCPJ1598C',
    aadhaarNumber: '306643611995',
    state: 'Rajasthan',
    city: 'vadodara',
    pincode: '390044',
  })

  // Password tab state
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)

  if (!isOpen) return null

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        onShowToast?.('File size exceeds 2MB limit')
        return
      }
      const reader = new FileReader()
      reader.onload = () => {
        setProfileImage(reader.result)
        onShowToast?.('Profile photo updated')
      }
      reader.readAsDataURL(file)
    }
  }

  const handleRemovePhoto = () => {
    setProfileImage(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
    onShowToast?.('Profile photo reset to default')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (activeTab === 'edit') {
      onSave?.(formData)
      onShowToast?.('Merchant profile saved successfully')
      onClose()
    } else {
      if (!passwordData.currentPassword) {
        onShowToast?.('Please enter your current password')
        return
      }
      if (passwordData.newPassword.length < 8) {
        onShowToast?.('New password must be at least 8 characters')
        return
      }
      if (passwordData.newPassword !== passwordData.confirmPassword) {
        onShowToast?.('New passwords do not match')
        return
      }
      onShowToast?.('Password updated successfully')
      onClose()
    }
  }

  const copyToClipboard = (text, label) => {
    navigator.clipboard?.writeText(text).then(() => {
      onShowToast?.(`Copied ${label}: ${text}`)
    })
  }

  const formatAadhaar = (val) => {
    if (!val) return ''
    const clean = val.replace(/\s+/g, '')
    if (showAadhaar) {
      return clean.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3')
    }
    return `•••• •••• ${clean.slice(-4)}`
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-md p-3 sm:p-5 overflow-y-auto animate-fade-in">
      <div className="bg-surface border border-borderDefault rounded-2xl max-w-5xl w-full shadow-2xl overflow-hidden my-auto transition-all">
        {/* ==========================================================================
            MODAL HEADER: PURE NYRO BRAND IDENTITY
            ========================================================================== */}
        <div className="px-6 py-4 border-b border-borderSubtle bg-gradient-to-r from-subtle/80 via-surface to-subtle/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* NYRO Official Geometric Folded 'N' Emblem */}
            <div className="flex items-center gap-2.5">
              <svg className="w-8 h-8 shrink-0" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="4" y="4" width="7.5" height="28" fill="#0F1E3D" />
                <rect x="24.5" y="4" width="7.5" height="28" fill="#0F1E3D" />
                <polygon points="24.5,4 32,4 32,12.5" fill="#E6552B" />
                <polygon points="4,4 11.5,4 32,32 24.5,32" fill="#2E489E" />
                <polygon points="4,4 11.5,4 11.5,14.2" fill="#091328" fillOpacity="0.35" />
              </svg>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[17px] font-black tracking-wider text-inkPrimary">NYRO</span>
                  <span className="text-[10px] font-bold tracking-widest text-brand uppercase px-1.5 py-0.5 rounded bg-brandTint border border-brand/20">
                    MERCHANT CENTER
                  </span>
                </div>
                <p className="text-[11px] text-inkMuted font-medium">Retailer Account & Verification Settings</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                KYC Verified
              </span>
              <span className="text-xs font-mono px-2 py-1 rounded-md bg-subtle text-inkSecondary border border-borderDefault">
                ID: #132
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-inkMuted hover:text-inkPrimary hover:bg-subtle transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* ==========================================================================
            MODAL BODY: 2-COLUMN DESIGNED INTERFACE
            ========================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-borderSubtle">
          {/* ======================================================================
              LEFT COLUMN: EXECUTIVE MERCHANT PASSPORT & VERIFICATION SUMMARY
              ====================================================================== */}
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
                        CB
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

              {/* Group 1: Business Identification */}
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
                        onClick={() => copyToClipboard(formData.panNumber, 'PAN')}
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
                        onClick={() => setShowAadhaar((prev) => !prev)}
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
                            <circle cx="12" cy="12" r="3" />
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

          {/* ======================================================================
              RIGHT COLUMN: CRAFTED INTERACTIVE SETTINGS & EDIT FORMS
              ====================================================================== */}
          <div className="lg:col-span-8 p-6 flex flex-col justify-between">
            <div>
              {/* Segmented Control Pill Tabs */}
              <div className="flex items-center justify-between border-b border-borderSubtle pb-4 mb-6">
                <div className="inline-flex p-1 bg-subtle rounded-xl border border-borderDefault gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('edit')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'edit'
                      ? 'bg-surface text-inkPrimary shadow-xs'
                      : 'text-inkSecondary hover:text-inkPrimary'
                      }`}
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <span>General Profile</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('password')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'password'
                      ? 'bg-surface text-inkPrimary shadow-xs'
                      : 'text-inkSecondary hover:text-inkPrimary'
                      }`}
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="11" width="18" height="11" rx="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <span>Security & Password</span>
                  </button>
                </div>

                <div className="hidden sm:block text-[11px] text-inkMuted">
                  Last updated: Today, 09:30 AM
                </div>
              </div>

              {/* ================================================================
                  TAB 1: GENERAL PROFILE FORM
                  ================================================================ */}
              {activeTab === 'edit' ? (
                <form id="profileForm" onSubmit={handleSubmit} className="space-y-5">
                  {/* Avatar Upload Card */}
                  <div className="flex items-center gap-4.5 p-4 rounded-xl border border-borderDefault bg-subtle/50">
                    <div className="relative shrink-0">
                      {profileImage ? (
                        <img
                          src={profileImage}
                          alt="Preview"
                          className="w-16 h-16 rounded-full object-cover ring-2 ring-brand/40 shadow-xs"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#0F1E3D] to-[#2E489E] flex items-center justify-center text-white text-lg font-bold shadow-xs">
                          CB
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="text-[13.5px] font-bold text-inkPrimary">Profile Avatar</h4>
                      <p className="text-[11.5px] text-inkMuted mb-2.5">
                        Recommended 400×400px. Supports PNG, JPG, or SVG under 2MB.
                      </p>

                      <div className="flex items-center gap-2.5">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                          id="avatar-upload-input"
                        />
                        <label
                          htmlFor="avatar-upload-input"
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-surface border border-borderDefault text-inkPrimary hover:bg-subtle hover:border-brand shadow-2xs transition-colors cursor-pointer flex items-center gap-1.5"
                        >
                          <svg className="w-3.5 h-3.5 text-brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="17 8 12 3 7 8" />
                            <line x1="12" y1="3" x2="12" y2="15" />
                          </svg>
                          <span>Upload Photo</span>
                        </label>

                        {profileImage && (
                          <button
                            type="button"
                            onClick={handleRemovePhoto}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Form Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Full Name */}
                    <div>
                      <label className="block text-[12px] font-bold text-inkPrimary mb-1.5">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <svg className="w-4 h-4 text-inkMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                        <input
                          type="text"
                          name="fullName"
                          value={formData.fullName}
                          onChange={handleChange}
                          required
                          className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-surface border border-borderDefault text-[13px] text-inkPrimary font-medium focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
                        />
                      </div>
                    </div>

                    {/* Email */}
                    <div>
                      <label className="block text-[12px] font-bold text-inkPrimary mb-1.5">
                        Email Address <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <svg className="w-4 h-4 text-inkMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                          <polyline points="22,6 12,13 2,6" />
                        </svg>
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          required
                          className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-surface border border-borderDefault text-[13px] text-inkPrimary font-medium focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
                        />
                      </div>
                    </div>

                    {/* Phone */}
                    <div>
                      <label className="block text-[12px] font-bold text-inkPrimary mb-1.5">
                        Phone Number <span className="text-red-500">*</span>
                      </label>
                      <div className="relative flex rounded-xl border border-borderDefault overflow-hidden focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15 bg-surface transition-all">
                        <span className="inline-flex items-center px-3 text-xs font-bold text-inkMuted bg-subtle border-r border-borderDefault">
                          +91
                        </span>
                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          maxLength={10}
                          required
                          className="flex-1 h-10 px-3 text-[13px] text-inkPrimary font-semibold tabular-nums focus:outline-none bg-transparent"
                        />
                      </div>
                    </div>

                    {/* Date of Birth */}
                    <div>
                      <label className="block text-[12px] font-bold text-inkPrimary mb-1.5">
                        Date of Birth
                      </label>
                      <div className="relative">
                        <svg className="w-4 h-4 text-inkMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="4" width="18" height="18" rx="2" />
                          <line x1="16" y1="2" x2="16" y2="6" />
                          <line x1="8" y1="2" x2="8" y2="6" />
                          <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                        <input
                          type="text"
                          name="dob"
                          value={formData.dob}
                          onChange={handleChange}
                          placeholder="DD/MM/YYYY"
                          className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-surface border border-borderDefault text-[13px] text-inkPrimary font-medium focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
                        />
                      </div>
                    </div>

                    {/* Shop / Business Name */}
                    <div>
                      <label className="block text-[12px] font-bold text-inkPrimary mb-1.5">
                        Shop Name / Business Title
                      </label>
                      <div className="relative">
                        <svg className="w-4 h-4 text-inkMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                          <polyline points="9 22 9 12 15 12 15 22" />
                        </svg>
                        <input
                          type="text"
                          name="shopName"
                          value={formData.shopName}
                          onChange={handleChange}
                          className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-surface border border-borderDefault text-[13px] text-inkPrimary font-medium focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
                        />
                      </div>
                    </div>

                    {/* Address */}
                    <div>
                      <label className="block text-[12px] font-bold text-inkPrimary mb-1.5">
                        Registered Street Address
                      </label>
                      <div className="relative">
                        <svg className="w-4 h-4 text-inkMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                          <circle cx="12" cy="10" r="3" />
                        </svg>
                        <input
                          type="text"
                          name="address"
                          value={formData.address}
                          onChange={handleChange}
                          className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-surface border border-borderDefault text-[13px] text-inkPrimary font-medium focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
                        />
                      </div>
                    </div>

                    {/* State / City */}
                    <div>
                      <label className="block text-[12px] font-bold text-inkPrimary mb-1.5">
                        State & City
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          name="city"
                          value={formData.city}
                          onChange={handleChange}
                          placeholder="City"
                          className="w-full h-10 px-3 rounded-xl bg-surface border border-borderDefault text-[13px] text-inkPrimary font-medium focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
                        />
                        <input
                          type="text"
                          name="state"
                          value={formData.state}
                          onChange={handleChange}
                          placeholder="State"
                          className="w-full h-10 px-3 rounded-xl bg-surface border border-borderDefault text-[13px] text-inkPrimary font-medium focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
                        />
                      </div>
                    </div>

                    {/* Pincode */}
                    <div>
                      <label className="block text-[12px] font-bold text-inkPrimary mb-1.5">
                        Pincode
                      </label>
                      <input
                        type="text"
                        name="pincode"
                        value={formData.pincode}
                        onChange={handleChange}
                        maxLength={6}
                        className="w-full h-10 px-3 rounded-xl bg-surface border border-borderDefault text-[13px] text-inkPrimary font-mono font-semibold tabular-nums focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
                      />
                    </div>

                    {/* PAN Number */}
                    <div>
                      <label className="block text-[12px] font-bold text-inkPrimary mb-1.5">
                        PAN Identification Number
                      </label>
                      <input
                        type="text"
                        name="panNumber"
                        value={formData.panNumber}
                        onChange={(e) => setFormData((prev) => ({ ...prev, panNumber: e.target.value.toUpperCase() }))}
                        maxLength={10}
                        className="w-full h-10 px-3 rounded-xl bg-surface border border-borderDefault text-[13px] text-inkPrimary font-mono font-bold uppercase tracking-wider focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
                      />
                    </div>

                    {/* Aadhaar Number */}
                    <div>
                      <label className="block text-[12px] font-bold text-inkPrimary mb-1.5">
                        Aadhaar Number
                      </label>
                      <input
                        type="text"
                        name="aadhaarNumber"
                        value={formData.aadhaarNumber}
                        onChange={handleChange}
                        maxLength={12}
                        className="w-full h-10 px-3 rounded-xl bg-surface border border-borderDefault text-[13px] text-inkPrimary font-mono font-bold tracking-wider focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
                      />
                    </div>
                  </div>
                </form>
              ) : (
                /* ================================================================
                    TAB 2: SECURITY & PASSWORD
                    ================================================================ */
                <form id="profileForm" onSubmit={handleSubmit} className="space-y-4 max-w-lg">
                  <div className="p-3.5 rounded-xl bg-brandTint border border-brand/20 flex items-start gap-3">
                    <svg className="w-4 h-4 text-brand shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="16" x2="12" y2="12" />
                      <line x1="12" y1="8" x2="12.01" y2="8" />
                    </svg>
                    <p className="text-xs text-inkSecondary leading-relaxed">
                      Choose a strong password containing at least 8 characters, with a mix of letters, numbers, and symbols to secure your NYRO merchant wallet.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[12px] font-bold text-inkPrimary mb-1.5">
                      Current Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={passwordData.currentPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                        required
                        placeholder="Enter your current password"
                        className="w-full h-10 px-3.5 pr-10 rounded-xl bg-surface border border-borderDefault text-[13px] text-inkPrimary focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-inkMuted hover:text-inkPrimary p-1 cursor-pointer"
                      >
                        {showPassword ? (
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                            <line x1="1" y1="1" x2="23" y2="23" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] font-bold text-inkPrimary mb-1.5">
                      New Password <span className="text-red-500">*</span>
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                      required
                      placeholder="At least 8 characters"
                      className="w-full h-10 px-3.5 rounded-xl bg-surface border border-borderDefault text-[13px] text-inkPrimary focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-bold text-inkPrimary mb-1.5">
                      Confirm New Password <span className="text-red-500">*</span>
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                      required
                      placeholder="Re-type new password"
                      className="w-full h-10 px-3.5 rounded-xl bg-surface border border-borderDefault text-[13px] text-inkPrimary focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
                    />
                  </div>
                </form>
              )}
            </div>

            {/* ==================================================================
                MODAL ACTIONS FOOTER
                ================================================================== */}
            <div className="pt-5 mt-6 border-t border-borderSubtle flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-[11.5px] text-inkMuted text-center sm:text-left">
                Updates sync immediately across your NYRO merchant sessions.
              </p>

              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-inkSecondary hover:text-inkPrimary hover:bg-subtle border border-borderDefault transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  form="profileForm"
                  className="px-6 py-2.5 rounded-xl text-xs font-bold text-white transition-all shadow-md hover:shadow-lg cursor-pointer flex items-center gap-1.5 hover:opacity-95"
                  style={{ background: 'linear-gradient(135deg, #0F1E3D 0%, #2E489E 100%)' }}
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>Save Changes</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
