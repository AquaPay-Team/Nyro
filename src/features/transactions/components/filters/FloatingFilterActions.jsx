import React from 'react'

export default function FloatingFilterActions({
  onReset,
  onApply,
  resetLabel = 'Reset',
  applyLabel = 'Apply Filters',
}) {
  return (
    <div className="pt-2 border-t border-borderSubtle grid grid-cols-2 gap-2">
      <button
        type="button"
        onClick={onReset}
        className="h-9 rounded-xl border border-borderDefault text-xs font-bold text-inkSecondary hover:text-inkPrimary hover:bg-subtle transition-colors cursor-pointer"
      >
        {resetLabel}
      </button>
      <button
        type="button"
        onClick={onApply}
        className="h-9 rounded-xl bg-[#00B074] hover:bg-[#009e68] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
      >
        {applyLabel}
      </button>
    </div>
  )
}
