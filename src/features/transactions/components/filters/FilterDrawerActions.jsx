import React from 'react'

export default function FilterDrawerActions({
  onReset,
  onApply,
  resetLabel = 'Reset',
  applyLabel = 'Apply Filters',
}) {
  return (
    <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-end gap-3 mt-auto">
      <button
        type="button"
        onClick={onReset}
        className="h-10 px-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
      >
        {resetLabel}
      </button>
      <button
        type="button"
        onClick={onApply}
        className="h-10 px-6 rounded-xl bg-[#243C88] hover:bg-[#1E3A8A] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
      >
        {applyLabel}
      </button>
    </div>
  )
}
