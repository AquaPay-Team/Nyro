import React from 'react'

export default function FilterSelectField({
  label,
  value,
  options = [],
  onChange,
  isOpen = false,
  onToggle,
  floatingLabel = false,
  uppercase = false,
  placeholder,
  maxHeight = 'max-h-60',
}) {
  const displayLabel = placeholder || label
  const isSelectedActive = value && value !== 'All'

  return (
    <div className="relative">
      {/* Standard top label if not floating */}
      {!floatingLabel && label && (
        <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
          {label}
        </label>
      )}

      {/* Button / Trigger */}
      <div className="relative">
        {floatingLabel && label && (
          <span className="absolute -top-2 left-3 px-1.5 bg-white dark:bg-slate-900 text-[10px] font-bold text-blue-600 dark:text-blue-400 z-10 select-none">
            {label}
          </span>
        )}

        <button
          type="button"
          onClick={onToggle}
          className={`w-full h-11 px-3.5 rounded-xl border text-xs text-left font-medium flex items-center justify-between transition-all cursor-pointer shadow-2xs ${
            isOpen || (floatingLabel && isSelectedActive)
              ? 'border-blue-400 ring-2 ring-blue-500/15 bg-white dark:bg-slate-900 text-slate-900 dark:text-white'
              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-slate-400'
          }`}
        >
          <span
            className={`truncate ${
              uppercase ? 'uppercase font-semibold tracking-wider' : ''
            } ${!value || value === 'All' ? 'text-slate-700 dark:text-slate-300' : 'text-slate-900 dark:text-white font-semibold'}`}
          >
            {value === 'All' && !floatingLabel ? displayLabel : value}
          </span>
          <svg
            className={`w-4 h-4 text-slate-400 transition-transform duration-150 shrink-0 ${
              isOpen ? 'rotate-180 text-blue-500' : ''
            }`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </div>

      {/* Dropdown Options List */}
      {isOpen && (
        <div
          className={`absolute left-0 right-0 mt-1 ${maxHeight} overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-30 py-1 divide-y divide-slate-100 dark:divide-slate-800/50`}
        >
          {options.map((opt) => {
            const optVal = typeof opt === 'object' ? opt.value : opt
            const optLabel = typeof opt === 'object' ? opt.label : opt
            const isSelected = String(value).toUpperCase() === String(optVal).toUpperCase()

            return (
              <button
                key={optVal}
                type="button"
                onClick={() => onChange?.(optVal)}
                className={`w-full text-left px-4 py-2.5 text-xs font-semibold tracking-wide transition-colors cursor-pointer flex items-center justify-between ${
                  uppercase ? 'uppercase' : ''
                } ${
                  isSelected
                    ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className="truncate">{optLabel}</span>
                {isSelected && (
                  <svg
                    className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
