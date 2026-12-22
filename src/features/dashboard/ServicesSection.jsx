import { useRef, useEffect, useState, useMemo } from 'react'
import Icon from '../../components/common/Icon'
import { services } from '../../data/dashboardData'
import ErrorBoundary from '../../components/common/ErrorBoundary'
import { usePortalServices } from '../../hooks/usePortalServices'

const SCROLL_SPEED_PX_PER_SEC = 35 // Configurable speed (30-40 px/sec)

export default function ServicesSection({ onOpenModal, onShowToast }) {
  const { isPortalServiceEnabled } = usePortalServices()
  const scrollRef = useRef(null)
  const animFrameRef = useRef(null)
  const lastTimeRef = useRef(null)
  const isHoveredRef = useRef(false)
  const isInteractingRef = useRef(false)
  const isDraggingRef = useRef(false)
  const dragMovedRef = useRef(false)
  const dragStartXRef = useRef(0)
  const dragStartScrollLeftRef = useRef(0)
  const [isReducedMotion, setIsReducedMotion] = useState(false)

  const visibleServices = useMemo(
    () =>
      services.filter((s) => !s.portalCode || isPortalServiceEnabled(s.portalCode)),
    [isPortalServiceEnabled],
  )

  // Duplicate items for a seamless, continuous infinite scroll loop
  const duplicatedServices = useMemo(() => {
    return visibleServices.length > 0 ? [...visibleServices, ...visibleServices] : []
  }, [visibleServices])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = 0
    }
  }, [visibleServices.length])

  // Check prefers-reduced-motion media query
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined
    }
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setIsReducedMotion(mediaQuery.matches)

    const handleChange = (e) => setIsReducedMotion(e.matches)
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange)
      return () => mediaQuery.removeEventListener('change', handleChange)
    } else {
      mediaQuery.addListener(handleChange)
      return () => mediaQuery.removeListener(handleChange)
    }
  }, [])

  // Seamless boundary wrap helper
  const handleInfiniteWrap = () => {
    const el = scrollRef.current
    if (!el) return
    const halfWidth = el.scrollWidth / 2
    if (halfWidth <= 0) return

    if (el.scrollLeft >= halfWidth) {
      el.scrollLeft -= halfWidth
    } else if (el.scrollLeft <= 0) {
      el.scrollLeft += halfWidth
    }
  }

  // Continuous Auto-Scroll Engine using requestAnimationFrame
  useEffect(() => {
    if (isReducedMotion) return

    const step = (timestamp) => {
      if (!lastTimeRef.current) {
        lastTimeRef.current = timestamp
      }

      const elapsed = (timestamp - lastTimeRef.current) / 1000
      lastTimeRef.current = timestamp

      const el = scrollRef.current
      if (
        el &&
        !isHoveredRef.current &&
        !isInteractingRef.current &&
        !isDraggingRef.current &&
        !document.hidden
      ) {
        // Increment continuous scrollLeft
        el.scrollLeft += SCROLL_SPEED_PX_PER_SEC * elapsed
        handleInfiniteWrap()
      }

      animFrameRef.current = requestAnimationFrame(step)
    }

    animFrameRef.current = requestAnimationFrame(step)

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        // Reset timestamp when tab resumes to prevent large jump
        lastTimeRef.current = performance.now()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current)
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [isReducedMotion])

  // Manual button scroll handler
  const handleScroll = (direction) => {
    const el = scrollRef.current
    if (!el) return

    isInteractingRef.current = true
    const scrollAmount = direction === 'left' ? -300 : 300
    el.scrollBy({ left: scrollAmount, behavior: 'smooth' })

    // Resume normal flow after smooth scroll completes
    setTimeout(() => {
      isInteractingRef.current = false
      handleInfiniteWrap()
      lastTimeRef.current = performance.now()
    }, 400)
  }

  // Mouse Drag to Scroll handlers
  const handleMouseDown = (e) => {
    const el = scrollRef.current
    if (!el) return
    isDraggingRef.current = true
    dragMovedRef.current = false
    dragStartXRef.current = e.pageX - el.offsetLeft
    dragStartScrollLeftRef.current = el.scrollLeft
  }

  const handleMouseMove = (e) => {
    if (!isDraggingRef.current) return
    const el = scrollRef.current
    if (!el) return
    e.preventDefault()
    const x = e.pageX - el.offsetLeft
    const walk = (x - dragStartXRef.current) * 1.4
    if (Math.abs(walk) > 4) {
      dragMovedRef.current = true
    }
    el.scrollLeft = dragStartScrollLeftRef.current - walk
    handleInfiniteWrap()
  }

  const handleMouseUp = () => {
    isDraggingRef.current = false
    lastTimeRef.current = performance.now()
  }

  // Wheel handling to allow natural trackpad or wheel scrolling
  const handleWheel = (e) => {
    const el = scrollRef.current
    if (!el) return
    if (e.deltaX !== 0) {
      handleInfiniteWrap()
    }
  }

  return (
    <section
      aria-label="Services"
      className="space-y-3.5"
      style={{
        fontFamily:
          "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
      onMouseEnter={() => {
        isHoveredRef.current = true
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false
        isDraggingRef.current = false
        lastTimeRef.current = performance.now()
      }}
    >
      {/* Section Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="size-6 rounded-md bg-[#DDE9FF] dark:bg-blue-500/20 flex items-center justify-center text-[#1769E8] dark:text-blue-400 shrink-0">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
              className="size-7 rounded-full border border-blue-100 dark:border-blue-900/40 bg-white/90 dark:bg-white/10 hover:bg-[#DDE9FF] dark:hover:bg-blue-600/30 flex items-center justify-center text-[#1769E8] dark:text-blue-300 shadow-2xs transition-colors cursor-pointer"
            >
              <Icon name="left" size={13} strokeWidth={2.4} />
            </button>
            <button
              type="button"
              onClick={() => handleScroll('right')}
              aria-label="Scroll services right"
              className="size-7 rounded-full border border-blue-100 dark:border-blue-900/40 bg-white/90 dark:bg-white/10 hover:bg-[#DDE9FF] dark:hover:bg-blue-600/30 flex items-center justify-center text-[#1769E8] dark:text-blue-300 shadow-2xs transition-colors cursor-pointer"
            >
              <Icon name="right" size={13} strokeWidth={2.4} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onShowToast?.('Viewing all payment rails & services')}
            className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 dark:border-blue-900/40 bg-white/90 dark:bg-white/10 hover:bg-[#DDE9FF] dark:hover:bg-blue-600/30 px-3.5 py-1 text-xs font-semibold text-[#1769E8] dark:text-blue-300 shadow-2xs transition-colors cursor-pointer shrink-0"
          >
            <span>View All</span>
            <svg className="w-3.5 h-3.5 text-[#1769E8] dark:text-blue-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Seamless Auto-Scrolling & Draggable Carousel Track */}
      {visibleServices.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-borderDefault bg-surface/80 p-6 text-center text-xs text-inkMuted">
          No services are currently active. Enable services from Admin Service Manager.
        </div>
      ) : (
        <div
          ref={scrollRef}
          onScroll={handleInfiniteWrap}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onTouchStart={() => {
            isInteractingRef.current = true
          }}
          onTouchEnd={() => {
            isInteractingRef.current = false
            handleInfiniteWrap()
            lastTimeRef.current = performance.now()
          }}
          className="flex gap-4 overflow-x-auto pb-2 pt-0.5 select-none cursor-grab active:cursor-grabbing no-scrollbar [&::-webkit-scrollbar]:hidden"
          style={{
            scrollBehavior: 'auto', // Avoid CSS animation conflicts with requestAnimationFrame
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          {duplicatedServices.map((s, index) => (
            <ErrorBoundary
              key={`${s.id}-${index}`}
              name={`ServiceCard-${s.id}-${index}`}
              fallback={
                <div className="w-[270px] sm:w-[285px] shrink-0 rounded-2xl border border-blue-100/80 bg-gradient-to-br from-[#F5F8FF] via-[#F0F4FF] to-[#EEF3FF] p-5 min-h-[162px] flex flex-col justify-between text-center shadow-xs">
                  <div className="text-sm font-bold text-slate-900">{s.name}</div>
                  <div className="text-xs text-slate-500">Temporarily unavailable</div>
                </div>
              }
            >
              <button
                type="button"
                draggable="false"
                onClick={() => {
                  // Ignore click if user was dragging/swiping
                  if (!dragMovedRef.current) {
                    onOpenModal(s.name)
                  }
                }}
                className="w-[270px] sm:w-[285px] shrink-0 relative overflow-hidden rounded-2xl border border-blue-100/80 dark:border-blue-900/40 bg-gradient-to-br from-[#F5F8FF] via-[#F0F4FF] to-[#EEF3FF] dark:from-[#131F3B] dark:via-[#162548] dark:to-[#192A52] p-5 flex flex-col justify-between text-left shadow-[0_4px_18px_rgba(72,111,190,0.06)] hover:shadow-[0_8px_24px_rgba(72,111,190,0.12)] hover:border-blue-300/80 dark:hover:border-blue-500/60 hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
              >
                {/* Top Row: Elevated Icon */}
                <div className="flex items-center justify-between w-full pointer-events-none">
                  <div className="size-10 rounded-xl bg-[#DDE9FF] dark:bg-blue-500/20 border border-blue-200/60 dark:border-blue-400/20 flex items-center justify-center text-[#1769E8] dark:text-blue-400 group-hover:bg-[#1769E8] group-hover:text-white transition-all duration-300 shadow-2xs">
                    <Icon name={s.icon} size={18} strokeWidth={2} />
                  </div>
                </div>

                {/* Middle: Title & Clear Description */}
                <div className="my-3.5 pointer-events-none">
                  <div className="text-[15px] font-bold text-slate-900 dark:text-white group-hover:text-[#1769E8] dark:group-hover:text-blue-400 transition-colors">
                    {s.name}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed line-clamp-2 min-h-[34px]">
                    {s.description}
                  </div>
                </div>

                {/* Bottom: Action Pill Bar */}
                <div className="w-full pt-3 border-t border-blue-100/80 dark:border-blue-900/40 flex items-center justify-between pointer-events-none">
                  <span className="text-xs font-semibold text-[#1769E8] dark:text-blue-400 group-hover:translate-x-0.5 transition-transform">
                    {s.actionName}
                  </span>
                  <span className="size-6 rounded-full bg-white dark:bg-white/10 text-[#1769E8] dark:text-blue-300 group-hover:bg-[#1769E8] group-hover:text-white flex items-center justify-center transition-all duration-200 shadow-2xs">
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
