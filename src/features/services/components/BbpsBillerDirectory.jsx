import { useMemo, useState } from 'react'

const resolveBillerText = (biller) => {
  if (typeof biller === 'string') return biller
  return (
    biller?.billerName ||
    biller?.name ||
    biller?.title ||
    biller?.bankName ||
    biller?.label ||
    biller?.biller_name ||
    ''
  )
}

const resolveBillerId = (biller, idx) => {
  if (typeof biller === 'string') return `${biller}-${idx}`
  return biller?.id ?? biller?.billerId ?? biller?.biller_id ?? biller?.code ?? `biller-${idx}`
}

const getShortTag = (name) => {
  const words = name
    .replace(/credit card|bank|limited|ltd|india/gi, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (words.length === 0) return 'BBPS'
  return words.slice(0, 2).join(' ').toUpperCase()
}

const MinimalChip = () => (
  <svg viewBox="0 0 36 26" className="w-7 h-5 shrink-0" aria-hidden="true">
    <rect x="0.5" y="0.5" width="35" height="25" rx="4" fill="#F1F5F9" stroke="#CBD5E1" />
    <path d="M12 1V25M24 1V25M1 9H12M24 9H35M1 17H12M24 17H35" stroke="#94A3B8" strokeWidth="0.9" />
  </svg>
)

export default function BbpsBillerDirectory({
  billers = [],
  expanded = true,
  onToggleExpand,
  onSelectBiller,
}) {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredBillers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return billers
    return billers.filter((b) => resolveBillerText(b).toLowerCase().includes(q))
  }, [billers, searchQuery])

  const visibleBillers = expanded ? filteredBillers : filteredBillers.slice(0, 8)

  return (
    <div className="space-y-4">
      <style>{`
        @keyframes cardSlideIn {
          0% {
            opacity: 0;
            transform: translateY(14px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .bbps-card-enter {
          animation: cardSlideIn 0.38s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
      `}</style>

      {/* Top Filter & Collapse Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter credit card bank..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-700"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] font-semibold text-slate-500">
            {filteredBillers.length} BILLERS
          </span>
          {typeof onToggleExpand === 'function' && filteredBillers.length > 8 && (
            <button
              type="button"
              onClick={onToggleExpand}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            >
              {expanded ? 'Show Less' : `Show All (${filteredBillers.length})`}
            </button>
          )}
        </div>
      </div>

      {/* Monochrome Architectural Card Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {visibleBillers.map((biller, idx) => {
          const id = resolveBillerId(biller, idx)
          const displayName = resolveBillerText(biller)
          const shortTag = getShortTag(displayName)

          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectBiller?.(biller)}
              style={{ animationDelay: `${Math.min(idx * 25, 450)}ms` }}
              className="bbps-card-enter group relative flex h-36 w-full flex-col justify-between overflow-hidden rounded-xl border border-slate-200/90 bg-white p-4 text-left text-slate-900 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:border-slate-400 hover:shadow-md focus:outline-none cursor-pointer"
            >
              {/* Left Edge Active Slide Bar */}
              <span className="absolute inset-y-0 left-0 w-1 -translate-x-full bg-slate-900 transition-transform duration-300 ease-out group-hover:translate-x-0" />

              {/* Subtle Architectural Geometric Shapes */}
              <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full border border-slate-200/80 transition-transform duration-500 ease-out group-hover:scale-125" />
              <div className="pointer-events-none absolute -right-3 -top-3 h-14 w-14 rounded-full border border-slate-100 transition-transform duration-500 ease-out group-hover:scale-110" />

              {/* Hover Diagonal Light Sweep Slide */}
              <div className="pointer-events-none absolute inset-0 -translate-x-full skew-x-[-20deg] bg-gradient-to-r from-transparent via-slate-100/80 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[150%]" />

              {/* Top Row: Minimal Chip + Monospace Tag */}
              <div className="relative z-10 flex items-center justify-between">
                <MinimalChip />
                <span className="font-mono text-[10px] font-semibold tracking-widest uppercase text-slate-400 transition-colors duration-200 group-hover:text-slate-600">
                  {shortTag}
                </span>
              </div>

              {/* Bottom Row: Bank Name + Sliding Arrow */}
              <div className="relative z-10 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="line-clamp-1 text-sm font-bold tracking-tight text-slate-900">
                    {displayName}
                  </h3>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                    Credit Card • BBPS
                  </p>
                </div>

                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-xs text-slate-600 opacity-70 transition-all duration-300 group-hover:translate-x-0.5 group-hover:border-slate-300 group-hover:opacity-100">
                  →
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
