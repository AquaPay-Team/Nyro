import React from 'react'

export default function FloatingFilterHeader({
  title = 'Transaction Filters',
  onClose,
}) {
  return (
    <div className="flex items-center justify-between pb-3 border-b border-borderSubtle">
      <h4 className="text-sm font-bold text-inkPrimary">{title}</h4>
      <button
        type="button"
        onClick={onClose}
        className="text-inkMuted hover:text-inkPrimary p-1 rounded-md transition-colors cursor-pointer"
        aria-label="Close filters"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  )
}
