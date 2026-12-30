import { useMemo, useRef } from 'react'
import Icon from '../../components/common/Icon'
import { services } from '../../data/dashboardData'
import ErrorBoundary from '../../components/common/ErrorBoundary'
import { usePortalServices } from '../../hooks/usePortalServices'

/**
 * Dashboard Services section showing only enabled services.
 * - <= 4 services: static responsive grid
 * - > 4 services: manually scrollable horizontal row with arrow buttons (no auto-scroll)
 */
export default function ServicesSection({ onOpenModal, onShowToast }) {
  const { isPortalServiceEnabled } = usePortalServices()
  const scrollRef = useRef(null)

  const visibleServices = useMemo(
    () =>
      services.filter((s) => !s.portalCode || isPortalServiceEnabled(s.portalCode)),
    [isPortalServiceEnabled],
  )

  const isScrollable = visibleServices.length > 4

  const handleScroll = (direction) => {
    const el = scrollRef.current
    if (!el) return
    el.scrollBy({
      left: direction === 'left' ? -300 : 300,
      behavior: 'smooth',
    })
  }

  return (
    <section
      aria-label="Services"
      className="space-y-3.5"
      style={{
        fontFamily:
          "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Section Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="size-7 rounded-lg bg-brandTint border border-brand/15 flex items-center justify-center text-brand shrink-0">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </div>
          <h2 className="text-[16px] font-bold tracking-tight text-inkPrimary">Services</h2>
          <span className="h-4 w-px bg-borderDefault hidden sm:inline-block" aria-hidden="true" />
          <span className="text-[12.5px] text-inkMuted font-medium hidden sm:inline">
            Instant payment rails &amp; utility actions
          </span>
        </div>

        {isScrollable && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleScroll('left')}
              aria-label="Scroll services left"
              className="btn-secondary size-7 rounded-lg flex items-center justify-center cursor-pointer"
            >
              <Icon name="left" size={13} strokeWidth={2.4} />
            </button>
            <button
              type="button"
              onClick={() => handleScroll('right')}
              aria-label="Scroll services right"
              className="btn-secondary size-7 rounded-lg flex items-center justify-center cursor-pointer"
            >
              <Icon name="right" size={13} strokeWidth={2.4} />
            </button>
          </div>
        )}
      </div>

      {/* Static Grid (<= 4) or Manual Horizontal Scroll (> 4) */}
      {visibleServices.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-borderDefault bg-surface/80 p-6 text-center text-xs text-inkMuted">
          No services are currently active. Enable services from Admin Service Manager.
        </div>
      ) : (
        <div
          ref={scrollRef}
          className={
            isScrollable
              ? 'flex gap-4 overflow-x-auto pb-2 pt-0.5 snap-x snap-mandatory scroll-smooth no-scrollbar [&::-webkit-scrollbar]:hidden'
              : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
          }
          style={isScrollable ? { scrollbarWidth: 'none', msOverflowStyle: 'none' } : undefined}
        >
          {visibleServices.map((s) => (
            <ErrorBoundary
              key={s.id}
              name={`ServiceCard-${s.id}`}
              fallback={
                <div
                  className={`${isScrollable ? 'w-[260px] sm:w-[275px] shrink-0 snap-start' : 'w-full'} rounded-2xl border border-borderDefault bg-surface p-5 min-h-[162px] flex flex-col justify-between text-center shadow-xs`}
                >
                  <div className="text-sm font-bold text-inkPrimary">{s.name}</div>
                  <div className="text-xs text-inkMuted">Temporarily unavailable</div>
                </div>
              }
            >
              <button
                type="button"
                onClick={() => onOpenModal(s.name)}
                className={`${isScrollable ? 'w-[260px] sm:w-[275px] shrink-0 snap-start' : 'w-full'} relative overflow-hidden rounded-2xl border border-borderDefault bg-surface p-5 flex flex-col justify-between text-left shadow-xs hover:shadow-md hover:border-brand/40 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group`}
              >
                {/* Top Row: Elevated Icon */}
                <div className="flex items-center justify-between w-full pointer-events-none">
                  <div className="size-10 rounded-xl bg-brandTint border border-brand/15 flex items-center justify-center text-brand group-hover:bg-[var(--brand-primary)] group-hover:text-white group-hover:border-transparent transition-all duration-200">
                    <Icon name={s.icon} size={18} strokeWidth={2} />
                  </div>
                </div>

                {/* Middle: Title & Clear Description */}
                <div className="my-3.5 pointer-events-none">
                  <div className="text-[15px] font-bold text-inkPrimary group-hover:text-brand transition-colors">
                    {s.name}
                  </div>
                  <div className="text-xs text-inkMuted mt-1 leading-relaxed line-clamp-2 min-h-[34px]">
                    {s.description}
                  </div>
                </div>

                {/* Bottom: Action Footer Bar */}
                <div className="w-full pt-3 border-t border-borderSubtle flex items-center justify-between pointer-events-none">
                  <span className="text-xs font-semibold text-brand group-hover:translate-x-0.5 transition-transform">
                    {s.actionName}
                  </span>
                  <span className="size-6 rounded-lg bg-brandTint text-brand group-hover:bg-[var(--brand-primary)] group-hover:text-white flex items-center justify-center transition-all duration-200">
                    <svg className="w-3 h-3 transition-transform group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </span>
                </div>
              </button>
            </ErrorBoundary>
          ))}
        </div>
      )}
    </section>
  )
}
