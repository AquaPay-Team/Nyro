import React from 'react'

export default function FloatingFilterSelect({
  label,
  value,
  options = [],
  onChange,
  isOpen = false,
  onToggle,
  maxHeight = 'max-h-60',
  activeBorderColor = 'border-[#00B074]',
}) {
  const isSelectedActive = value && value !== 'All' && value !== 'All Statuses'

  return (
    <div className="space-y-1 relative">
      {label && (
        <label className="block text-xs font-semibold text-inkPrimary">
          {label}
        </label>
      )}

      {/* Select Trigger matching reference screenshot */}
      <button
        type="button"
        onClick={onToggle}
        className={`w-full h-10 px-3 rounded-lg border text-xs text-left font-medium flex items-center justify-between transition-all cursor-pointer shadow-2xs ${
          isOpen || isSelectedActive
            ? `${activeBorderColor} ring-1 ring-[#00B074]/30 bg-surface text-inkPrimary`
            : 'border-borderDefault bg-surface text-inkPrimary hover:border-borderDefault/80'
        }`}
      >
        <span className="truncate">
          {value || (options[0]?.label || options[0] || 'Select')}
        </span>
        <svg
          className={`w-4 h-4 text-inkMuted transition-transform duration-150 shrink-0 ${
            isOpen ? 'rotate-180 text-[#00B074]' : ''
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {/* Floating Options Menu matching media_1796040254247_d9165446.png */}
      {isOpen && (
        <div
          className={`absolute left-0 right-0 top-full mt-1 ${maxHeight} overflow-y-auto bg-surface border border-borderDefault rounded-lg shadow-xl z-50 py-1 divide-y divide-borderSubtle/40`}
        >
          {options.map((opt) => {
            const optVal = typeof opt === 'object' ? opt.value : opt
            const optLabel = typeof opt === 'object' ? opt.label : opt
            const isSelected = String(value).toLowerCase() === String(optVal).toLowerCase()

            return (
              <button
                key={optVal}
                type="button"
                onClick={() => onChange?.(optVal)}
                className={`w-full text-left px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer flex items-center justify-between ${
                  isSelected
                    ? 'bg-[#1E6DEB] text-white font-semibold'
                    : 'text-inkSecondary hover:text-inkPrimary hover:bg-subtle'
                }`}
              >
                <span className="truncate">{optLabel}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
