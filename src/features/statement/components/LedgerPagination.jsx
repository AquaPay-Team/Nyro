import React from 'react'

export default function LedgerPagination({
  currentPage = 1,
  totalPages = 1,
  totalCount = 0,
  pageSize = '10',
  onPageChange,
  isSettlement = false,
}) {
  const limit = parseInt(pageSize, 10) || 10
  const startItem = totalCount === 0 ? 0 : (currentPage - 1) * limit + 1
  const endItem = Math.min(currentPage * limit, totalCount)

  return (
    <div className="p-4 border-t border-borderSubtle flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-inkSecondary">
      <div>
        Showing <strong className="text-inkPrimary">{startItem}</strong> to{' '}
        <strong className="text-inkPrimary">{endItem}</strong> of{' '}
        <strong className="text-inkPrimary">{totalCount}</strong> entries
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange?.(Math.max(currentPage - 1, 1))}
            className="px-2.5 py-1 rounded-md border border-borderDefault bg-surface text-inkSecondary hover:text-inkPrimary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            ← Previous
          </button>

          {Array.from({ length: Math.min(totalPages, 5) }).map((_, idx) => {
            const pageNum = idx + 1
            const isActive = pageNum === currentPage
            return (
              <button
                key={pageNum}
                type="button"
                onClick={() => onPageChange?.(pageNum)}
                className={`w-7 h-7 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? isSettlement
                      ? 'bg-[#00B074] text-white shadow-2xs'
                      : 'bg-brand text-white shadow-2xs'
                    : 'border border-borderDefault bg-surface text-inkSecondary hover:text-inkPrimary hover:bg-subtle'
                }`}
              >
                {pageNum}
              </button>
            )
          })}

          {totalPages > 5 && <span className="px-1 text-inkMuted">...</span>}

          {totalPages > 5 && (
            <button
              type="button"
              onClick={() => onPageChange?.(totalPages)}
              className={`w-7 h-7 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                currentPage === totalPages
                  ? isSettlement
                    ? 'bg-[#00B074] text-white shadow-2xs'
                    : 'bg-brand text-white shadow-2xs'
                  : 'border border-borderDefault bg-surface text-inkSecondary hover:text-inkPrimary hover:bg-subtle'
              }`}
            >
              {totalPages}
            </button>
          )}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange?.(Math.min(currentPage + 1, totalPages))}
            className="px-2.5 py-1 rounded-md border border-borderDefault bg-surface text-inkSecondary hover:text-inkPrimary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            Next →
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-inkMuted pl-2 border-l border-borderSubtle">
          <span>Go to page:</span>
          <input
            type="number"
            min="1"
            max={totalPages}
            value={currentPage}
            onChange={(e) => {
              const p = parseInt(e.target.value, 10)
              if (!isNaN(p) && p >= 1 && p <= totalPages) {
                onPageChange?.(p)
              }
            }}
            className="w-12 h-7 px-1.5 rounded border border-borderDefault bg-surface text-center font-semibold text-inkPrimary text-xs focus:outline-none focus:border-brand"
          />
          <span>of {totalPages}</span>
        </div>
      </div>
    </div>
  )
}
