import React from 'react'

export default function ProfilePasswordForm({
  passwordData,
  setPasswordData,
  showPassword,
  setShowPassword,
  onSubmit,
}) {
  return (
    <form id="profileForm" onSubmit={onSubmit} className="space-y-4 max-w-lg">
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
  )
}
