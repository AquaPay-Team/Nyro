import { useRef } from 'react'
import Icon from '../../components/common/Icon'
import { services } from '../../data/dashboardData'
import ErrorBoundary from '../../components/common/ErrorBoundary'

export default function ServicesSection({ onOpenModal, onShowToast }) {
  const scrollRef = useRef(null)

  const handleScroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = direction === 'left' ? -290 : 290
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' })
    }
  }

  return (
    <section aria-label="Services" className="space-y-3.5">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="size-6 rounded-md bg-slate-100 dark:bg-white/10 flex items-center justify-center text-inkPrimary shrink-0">
            <svg className="w-3.5 h-3.5 text-inkPrimary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </div>
          <h2 className="text-base font-semibold tracking-tight text-inkPrimary">Services</h2>
          <span className="h-4 w-px bg-borderDefault hidden sm:inline-block" aria-hidden="true" />
          <span className="text-[0.8125rem] text-inkMuted font-medium hidden sm:inline">
            Instant payment rails &amp; utility actions
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Scroll Navigation Chevrons */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleScroll('left')}
              aria-label="Scroll services left"
              className="size-7 rounded-full border border-borderDefault bg-surface hover:bg-subtle flex items-center justify-center text-inkSecondary hover:text-inkPrimary shadow-2xs transition-colors cursor-pointer"
            >
              <Icon name="left" size={13} strokeWidth={2.4} />
            </button>
            <button
              type="button"
              onClick={() => handleScroll('right')}
              aria-label="Scroll services right"
              className="size-7 rounded-full border border-borderDefault bg-surface hover:bg-subtle flex items-center justify-center text-inkSecondary hover:text-inkPrimary shadow-2xs transition-colors cursor-pointer"
            >
              <Icon name="right" size={13} strokeWidth={2.4} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onShowToast?.('Viewing all payment rails & services')}
            className="inline-flex items-center gap-1.5 rounded-full border border-borderDefault bg-surface hover:bg-subtle px-3.5 py-1 text-xs font-semibold text-inkPrimary shadow-2xs transition-colors cursor-pointer shrink-0"
          >
            <span>View All</span>
            <svg className="w-3.5 h-3.5 text-inkSecondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Horizontally Scrollable Services Track */}
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto pb-2 pt-0.5 scroll-smooth snap-x snap-mandatory"
        style={{ scrollbarWidth: 'thin' }}
      >
        {services.map((s) => (
          <ErrorBoundary
            key={s.id}
            name={`ServiceCard-${s.id}`}
            fallback={
              <div className="w-[260px] sm:w-[275px] shrink-0 snap-start rounded-2xl border border-borderDefault bg-surface p-5 min-h-[162px] flex flex-col justify-between text-center shadow-xs">
                <div className="text-sm font-bold text-inkPrimary">{s.name}</div>
                <div className="text-xs text-inkMuted">Temporarily unavailable</div>
              </div>
            }
          >
            <button
              type="button"
              onClick={() => onOpenModal(s.name)}
              className="w-[260px] sm:w-[275px] shrink-0 snap-start relative overflow-hidden rounded-2xl border border-borderDefault bg-surface p-5 min-h-[162px] flex flex-col justify-between text-left shadow-xs hover:border-brand/40 hover:shadow-md transition-all duration-200 cursor-pointer group"
            >
              {/* Concentric rings watermark matching reference image */}
              <span className="pointer-events-none absolute -right-6 -top-6 size-28 rounded-full border-2 border-blue-500/10 dark:border-white/5" />
              <span className="pointer-events-none absolute -right-14 -top-14 size-44 rounded-full border-2 border-blue-500/10 dark:border-white/5" />

              {/* Top Icon Circle */}
              <div className="relative z-10 size-9 rounded-full bg-slate-50 dark:bg-white/10 border border-slate-200/80 dark:border-white/15 flex items-center justify-center text-inkPrimary shrink-0 transition-transform group-hover:scale-105">
                <Icon name={s.icon} size={16} strokeWidth={1.9} />
              </div>

              {/* Title & Description */}
              <div className="relative z-10 my-2.5">
                <div className="text-[0.9375rem] font-bold text-inkPrimary group-hover:text-brand transition-colors">
                  {s.name}
                </div>
                <div className="text-xs text-inkMuted mt-1 leading-snug line-clamp-2">
                  {s.description}
                </div>
              </div>

              {/* Footer Link + Circular Chevron */}
              <div className="relative z-10 w-full pt-1 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{s.note}</span>
                <span className="size-6 rounded-full bg-slate-50 dark:bg-white/10 border border-slate-200/80 dark:border-white/15 flex items-center justify-center text-inkSecondary group-hover:translate-x-0.5 group-hover:border-brand/40 transition-all">
                  <Icon name="right" size={12} strokeWidth={2.4} />
                </span>
              </div>
            </button>
          </ErrorBoundary>
        ))}
      </div>
    </section>
  )
}
