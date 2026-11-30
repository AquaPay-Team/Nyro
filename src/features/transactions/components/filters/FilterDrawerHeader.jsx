import React from 'react'

export default function FilterDrawerHeader({
  title = 'Filters',
  onClose,
}) {
  return (
    <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200 dark:border-slate-800">
      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
        {title}
      </h2>
      <button
        type="button"
        onClick={onClose}
        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        aria-label="Close"
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  )
}
