import { useRef, useEffect, useState, useMemo } from 'react'
import Icon from '../../components/common/Icon'
import { services } from '../../data/dashboardData'
import ErrorBoundary from '../../components/common/ErrorBoundary'
import { usePortalServices } from '../../hooks/usePortalServices'

const SCROLL_SPEED_PX_PER_SEC = 38 // Smooth continuous speed (px/sec)
const LOOP_COPIES = 4 // Enough copies so maxScroll always exceeds one full loop width

export default function ServicesSection({ onOpenModal, onShowToast }) {
  const { isPortalServiceEnabled } = usePortalServices()
  const scrollRef = useRef(null)
  const animFrameRef = useRef(null)
  const lastTimeRef = useRef(null)
  const posRef = useRef(0) // Floating-point accumulator prevents sub-pixel rounding stalls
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

  const shouldScroll = visibleServices.length > 3

  // Repeat items only when more than 3 enabled services are present
  const duplicatedServices = useMemo(() => {
    if (visibleServices.length === 0) return []
    if (!shouldScroll) return visibleServices
    const items = []
    for (let i = 0; i < LOOP_COPIES; i += 1) {
      items.push(...visibleServices)
    }
    return items
  }, [visibleServices, shouldScroll])

  useEffect(() => {
    if (scrollRef.current) {
      posRef.current = 0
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

  // Seamless boundary wrap helper using one cycle width (scrollWidth / LOOP_COPIES)
  const handleInfiniteWrap = () => {
    if (!shouldScroll) return
    const el = scrollRef.current
    if (!el) return
    const cycleWidth = el.scrollWidth / LOOP_COPIES
    if (cycleWidth <= 0) return

    let next = el.scrollLeft
    if (next >= cycleWidth * 2) {
      next -= cycleWidth
      el.scrollLeft = next
    } else if (next <= 0) {
      next += cycleWidth
      el.scrollLeft = next
    }
    posRef.current = el.scrollLeft
  }

  // Continuous Auto-Scroll Engine using requestAnimationFrame + float accumulator
  useEffect(() => {
    if (isReducedMotion || !shouldScroll) return undefined

    lastTimeRef.current = performance.now()

    const step = (timestamp) => {
      if (!lastTimeRef.current) {
        lastTimeRef.current = timestamp
      }

      // Clamp elapsed to prevent big jumps after tab switch
      const elapsed = Math.min((timestamp - lastTimeRef.current) / 1000, 0.1)
      lastTimeRef.current = timestamp

      const el = scrollRef.current
      if (
        el &&
        !isHoveredRef.current &&
        !isInteractingRef.current &&
        !isDraggingRef.current &&
        !document.hidden
      ) {
        const cycleWidth = el.scrollWidth / LOOP_COPIES
        if (cycleWidth > 0) {
          posRef.current += SCROLL_SPEED_PX_PER_SEC * elapsed
          if (posRef.current >= cycleWidth * 2) {
            posRef.current -= cycleWidth
          } else if (posRef.current < 0) {
            posRef.current += cycleWidth
          }
          el.scrollLeft = posRef.current
        }
      }

      animFrameRef.current = requestAnimationFrame(step)
    }

    animFrameRef.current = requestAnimationFrame(step)

    const handleVisibilityChange = () => {
      if (!document.hidden) {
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
  }, [isReducedMotion, shouldScroll])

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

        <div className="flex items-center gap-2">
          {/* Scroll Navigation Chevrons (only when scrolling is active) */}
          {shouldScroll && (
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

          <button
            type="button"
            onClick={() => onShowToast?.('Viewing all payment rails & services')}
            className="btn-secondary inline-flex items-center gap-1.5 rounded-lg h-7 px-3 text-[12px] font-semibold cursor-pointer shrink-0"
          >
            <span>View All</span>
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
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
          className={
            shouldScroll
              ? 'flex gap-4 overflow-x-auto pb-2 pt-0.5 select-none cursor-grab active:cursor-grabbing no-scrollbar [&::-webkit-scrollbar]:hidden'
              : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pb-2 pt-0.5'
          }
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
                <div className={`${shouldScroll ? 'w-[270px] sm:w-[285px] shrink-0' : 'w-full'} rounded-2xl border border-borderDefault bg-surface p-5 min-h-[162px] flex flex-col justify-between text-center shadow-xs`}>
                  <div className="text-sm font-bold text-inkPrimary">{s.name}</div>
                  <div className="text-xs text-inkMuted">Temporarily unavailable</div>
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
                className={`${shouldScroll ? 'w-[270px] sm:w-[285px] shrink-0' : 'w-full'} relative overflow-hidden rounded-2xl border border-borderDefault bg-surface p-5 flex flex-col justify-between text-left shadow-xs hover:shadow-md hover:border-brand/40 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group`}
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
