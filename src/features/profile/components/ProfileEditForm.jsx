import React from 'react'
import { getInitials } from '../../../utils/formatters'

export default function ProfileEditForm({
  formData,
  setFormData,
  onChange,
  profileImage,
  fileInputRef,
  onImageUpload,
  onRemovePhoto,
  onSubmit,
}) {
  return (
    <form id="profileForm" onSubmit={onSubmit} className="space-y-5">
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
              {getInitials(formData?.fullName, 'NY')}
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h4 className="text-[13.5px] font-bold text-inkPrimary">Profile Avatar</h4>
          <p className="text-[11.5px] text-inkMuted mb-2.5">
            Recommended 400×400px. Supports PNG, JPG, or WEBP under 2MB.
          </p>

          <div className="flex items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={onImageUpload}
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
                onClick={onRemovePhoto}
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
              onChange={onChange}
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
              onChange={onChange}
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
              onChange={onChange}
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
              onChange={onChange}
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
              onChange={onChange}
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
              onChange={onChange}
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
              onChange={onChange}
              placeholder="City"
              className="w-full h-10 px-3 rounded-xl bg-surface border border-borderDefault text-[13px] text-inkPrimary font-medium focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
            />
            <input
              type="text"
              name="state"
              value={formData.state}
              onChange={onChange}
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
            onChange={onChange}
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
            onChange={(e) => setFormData?.((prev) => ({ ...prev, panNumber: e.target.value.toUpperCase() }))}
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
            onChange={onChange}
            maxLength={12}
            className="w-full h-10 px-3 rounded-xl bg-surface border border-borderDefault text-[13px] text-inkPrimary font-mono font-bold tracking-wider focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
          />
        </div>
      </div>
    </form>
  )
}
