import React from 'react'

export default function FloatingFilterInput({
  label = 'TXN ID',
  value,
  onChange,
  placeholder = 'Enter TXN ID',
}) {
  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-xs font-semibold text-inkPrimary">
          {label}
        </label>
      )}
      <input
        type="text"
        value={value || ''}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        className="w-full h-10 px-3 rounded-lg bg-surface border border-borderDefault text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#2E489E] focus:ring-1 focus:ring-[#2E489E]/30 shadow-2xs transition-all"
      />
    </div>
  )
}
