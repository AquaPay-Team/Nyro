import React, { useMemo, useState } from 'react'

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

const MinimalChip = ({ active = false }) => (
  <svg viewBox="0 0 36 26" className="w-7 h-5 shrink-0" aria-hidden="true">
    <rect
      x="0.5"
      y="0.5"
      width="35"
      height="25"
      rx="4"
      fill={active ? '#1E293B' : '#F1F5F9'}
      stroke={active ? '#475569' : '#CBD5E1'}
    />
    <path
      d="M12 1V25M24 1V25M1 9H12M24 9H35M1 17H12M24 17H35"
      stroke={active ? '#64748B' : '#94A3B8'}
      strokeWidth="0.9"
    />
  </svg>
)

export default function BbpsBillerDirectory({
  billers = [],
  selectedCard = null,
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
          const isSelected = Boolean(selectedCard) && selectedCard === displayName

          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectBiller?.(biller)}
              style={{ animationDelay: `${Math.min(idx * 25, 450)}ms` }}
              className={`bbps-card-enter group relative flex h-36 w-full flex-col justify-between overflow-hidden rounded-xl border p-4 text-left transition-all duration-300 ease-out focus:outline-none ${
                isSelected
                  ? 'border-slate-900 bg-slate-900 text-white shadow-md -translate-y-0.5'
                  : 'border-slate-200/90 bg-white text-slate-900 shadow-sm hover:border-slate-400 hover:shadow-md hover:-translate-y-1'
              }`}
            >
              {/* Left Edge Active Slide Bar */}
              <span
                className={`absolute inset-y-0 left-0 w-1 transition-transform duration-300 ease-out ${
                  isSelected
                    ? 'bg-slate-400 translate-x-0'
                    : 'bg-slate-900 -translate-x-full group-hover:translate-x-0'
                }`}
              />

              {/* Subtle Architectural Geometric Shapes */}
              <div
                className={`pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full border transition-transform duration-500 ease-out group-hover:scale-125 ${
                  isSelected ? 'border-white/10' : 'border-slate-200/80'
                }`}
              />
              <div
                className={`pointer-events-none absolute -right-3 -top-3 h-14 w-14 rounded-full border transition-transform duration-500 ease-out group-hover:scale-110 ${
                  isSelected ? 'border-white/10' : 'border-slate-100'
                }`}
              />

              {/* Hover Diagonal Light Sweep Slide */}
              <div
                className={`pointer-events-none absolute inset-0 -translate-x-full skew-x-[-20deg] transition-transform duration-700 ease-out group-hover:translate-x-[150%] ${
                  isSelected
                    ? 'bg-gradient-to-r from-transparent via-white/10 to-transparent'
                    : 'bg-gradient-to-r from-transparent via-slate-100/80 to-transparent'
                }`}
              />

              {/* Top Row: Minimal Chip + Monospace Tag */}
              <div className="relative z-10 flex items-center justify-between">
                <MinimalChip active={isSelected} />
                <span
                  className={`font-mono text-[10px] font-semibold tracking-widest uppercase transition-colors duration-200 ${
                    isSelected ? 'text-slate-300' : 'text-slate-400 group-hover:text-slate-600'
                  }`}
                >
                  {shortTag}
                </span>
              </div>

              {/* Bottom Row: Bank Name + Sliding Arrow */}
              <div className="relative z-10 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <h3
                    className={`line-clamp-1 text-sm font-bold tracking-tight ${
                      isSelected ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {displayName}
                  </h3>
                  <p
                    className={`mt-0.5 text-[11px] font-medium ${
                      isSelected ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {isSelected ? 'Selected Biller' : 'Credit Card • BBPS'}
                  </p>
                </div>

                <span
                  className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs transition-all duration-300 ${
                    isSelected
                      ? 'border-white/20 bg-white/10 text-white translate-x-0'
                      : 'border-slate-200 bg-slate-50 text-slate-600 opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:border-slate-300'
                  }`}
                >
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