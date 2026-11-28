import { useState, useEffect } from 'react'
import ErrorBoundary from '../../components/common/ErrorBoundary'
import Icon from '../../components/common/Icon'
import { MetricsSkeleton } from '../../components/common/SkeletonLoaders'
import { walletService } from '../../services/wallet/walletService'
import { defaultStats } from '../../data/dashboardData'

function Sparkline({ points = [], id }) {
  if (!points || points.length === 0) return null
  const width = 200
  const height = 48
  const max = Math.max(...points, 1)
  const min = Math.min(...points, 0)
  const range = max - min || 1

  const coords = points.map((val, idx) => {
    const x = (idx / (points.length - 1 || 1)) * (width - 8) + 2
    const y = height - 6 - ((val - min) / range) * (height - 14)
    return [x, y]
  })

  const linePath = coords.reduce((acc, [x, y], i, arr) => {
    if (i === 0) return `M ${x} ${y}`
    const [px, py] = arr[i - 1]
    const cx = (px + x) / 2
    return `${acc} C ${cx} ${py}, ${cx} ${y}, ${x} ${y}`
  }, '')

  const last = coords[coords.length - 1]
  const areaPath = `${linePath} L ${last[0]} ${height} L ${coords[0][0]} ${height} Z`

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-11 overflow-visible" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`spark-fill-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3B6BF1" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#3B6BF1" stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#spark-fill-${id})`} />
      <path d={linePath} fill="none" stroke="#3B6BF1" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r="3" fill="#2E489E" stroke="#FFFFFF" strokeWidth="1.25" />
    </svg>
  )
}

export default function MetricsSection({ onShowToast }) {
  const [period, setPeriod] = useState('Last 30 Days')
  const [stats, setStats] = useState(defaultStats)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    let isMounted = true
    walletService
      .getMetrics()
      .then((data) => {
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setStats(data)
        }
      })
      .catch(() => {})
    return () => {
      isMounted = false
    }
  }, [])

  if (isLoading) {
    return <MetricsSkeleton />
  }

  const activeStats = stats && stats.length > 0 ? stats : defaultStats

  return (
    <section aria-label="Summary Metrics" className="space-y-3.5">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <svg className="w-4 h-4 text-[#2E489E] dark:text-[#8BAFF7] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 3v18h18" />
            <rect x="7" y="10" width="3" height="7" rx="0.5" />
            <rect x="12" y="6" width="3" height="11" rx="0.5" />
            <rect x="17" y="13" width="3" height="4" rx="0.5" />
          </svg>
          <h2 className="text-base font-semibold tracking-tight text-inkPrimary">Summary</h2>
          <span className="h-4 w-px bg-borderDefault hidden sm:inline-block" aria-hidden="true" />
          <span className="text-[0.8125rem] text-inkMuted font-medium hidden sm:inline">
            Financial volume &amp; settlement overview
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            const next = period === 'Last 30 Days' ? 'Last 7 Days' : 'Last 30 Days'
            setPeriod(next)
            onShowToast?.(`Summary range: ${next}`)
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-borderDefault bg-surface hover:bg-subtle px-3.5 py-1.5 text-xs font-semibold text-inkPrimary shadow-2xs transition-colors cursor-pointer shrink-0"
        >
          <Icon name="calendar" size={13} strokeWidth={2} />
          <span>{period}</span>
          <svg className="w-3.5 h-3.5 text-inkMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {activeStats.map((s) => (
          <ErrorBoundary
            key={s.id}
            name={`MetricCard-${s.id}`}
            fallback={
              <div className="rounded-2xl border border-borderDefault bg-surface p-5 flex flex-col justify-between shadow-xs text-center min-h-[170px]">
                <div className="text-xs font-semibold text-inkMuted">{s.title}</div>
                <div className="text-xs text-inkMuted">Temporarily unavailable</div>
              </div>
            }
          >
            <div
              className="rounded-2xl border border-borderDefault bg-surface p-5 flex flex-col justify-between shadow-xs hover:border-brand/40 hover:shadow-md transition-all duration-200 group"
            >
              {/* Header: Icon Circle + Green Percentage Pill */}
              <div className="flex items-center justify-between">
                <div className="size-9 rounded-full bg-subtle border border-borderDefault flex items-center justify-center text-inkPrimary shrink-0 transition-transform group-hover:scale-105">
                  <Icon name={s.icon || 'trendingUp'} size={16} strokeWidth={1.9} />
                </div>
                {s.change && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M12 19V5M5 12l7-7 7 7" />
                    </svg>
                    {s.change}
                  </span>
                )}
              </div>

              {/* Value & Subtitle */}
              <div className="mt-3">
                <div className="text-[1.75rem] font-bold tracking-tight leading-[1.1] text-inkPrimary tabular-nums">
                  {s.value}
                </div>
                <div className="text-xs font-medium text-inkMuted mt-1">
                  {s.title} {s.label ? `(${s.label})` : ''}
                </div>
              </div>

              {/* Sparkline Chart */}
              <div className="my-2">
                <Sparkline points={s.sparkline} id={s.id} />
              </div>

              {/* Footer Link */}
              <button
                type="button"
                onClick={() => onShowToast?.(`Viewing ${s.title} breakdown`)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E489E] dark:text-[#8BAFF7] hover:underline cursor-pointer w-fit"
              >
                <span>View Details</span>
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </ErrorBoundary>
        ))}
      </div>
    </section>
  )
}
