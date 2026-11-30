import React from 'react'

export default function ProfileModalHeader({ onClose }) {
  return (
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
  )
}
