import React from 'react'

export default function ReportPagination({
  currentPage = 1,
  totalPages = 37,
  totalCount = 1811,
  pageSize = 50,
  onPageChange,
}) {
  const limit = parseInt(pageSize, 10) || 50
  const startItem = totalCount === 0 ? 0 : (currentPage - 1) * limit + 1
  const endItem = Math.min(currentPage * limit, totalCount)

  // Generate pagination page numbers
  const getPageNumbers = () => {
    const pages = []
    const total = Math.max(totalPages, 1)

    if (total <= 7) {
      for (let i = 1; i <= total; i++) pages.push(i)
    } else {
      if (currentPage <= 4) {
        pages.push(1, 2, 3, 4, 5, '...', total)
      } else if (currentPage >= total - 3) {
        pages.push(1, '...', total - 4, total - 3, total - 2, total - 1, total)
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', total)
      }
    }
    return pages
  }

  return (
    <div className="p-4 sm:p-5 border-t border-borderSubtle flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-inkSecondary">
      <div>
        Showing <strong className="font-semibold text-inkPrimary">{startItem}</strong> to{' '}
        <strong className="font-semibold text-inkPrimary">{endItem}</strong> of{' '}
        <strong className="font-semibold text-inkPrimary">{totalCount.toLocaleString()}</strong> entries
      </div>

      <div className="flex items-center gap-1.5 select-none">
        {/* First Page « */}
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange?.(1)}
          className="w-8 h-8 rounded-lg border border-borderDefault bg-surface text-inkSecondary hover:text-inkPrimary disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center transition-colors shadow-2xs"
          title="First Page"
        >
          «
        </button>

        {/* Previous Page ‹ */}
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange?.(Math.max(currentPage - 1, 1))}
          className="w-8 h-8 rounded-lg border border-borderDefault bg-surface text-inkSecondary hover:text-inkPrimary disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center transition-colors shadow-2xs"
          title="Previous Page"
        >
          ‹
        </button>

        {/* Page numbers */}
        {getPageNumbers().map((p, idx) => {
          if (p === '...') {
            return (
              <span key={`ellipsis-${idx}`} className="px-2 text-inkMuted text-xs">
                ...
              </span>
            )
          }

          const isActive = p === currentPage
          return (
            <button
              key={`page-${p}`}
              type="button"
              onClick={() => onPageChange?.(p)}
              className={`w-8 h-8 rounded-lg text-xs font-semibold flex items-center justify-center transition-all cursor-pointer shadow-2xs ${
                isActive
                  ? 'bg-brand text-white border border-brand'
                  : 'bg-surface text-inkSecondary hover:text-inkPrimary hover:bg-subtle border border-borderDefault'
              }`}
            >
              {p}
            </button>
          )
        })}

        {/* Next Page › */}
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange?.(Math.min(currentPage + 1, totalPages))}
          className="w-8 h-8 rounded-lg border border-borderDefault bg-surface text-inkSecondary hover:text-inkPrimary disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center transition-colors shadow-2xs"
          title="Next Page"
        >
          ›
        </button>

        {/* Last Page » */}
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange?.(totalPages)}
          className="w-8 h-8 rounded-lg border border-borderDefault bg-surface text-inkSecondary hover:text-inkPrimary disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center transition-colors shadow-2xs"
          title="Last Page"
        >
          »
        </button>
      </div>
    </div>
  )
}
