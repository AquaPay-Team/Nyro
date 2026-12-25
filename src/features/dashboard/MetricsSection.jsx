import { useMemo, useState } from 'react'
import ErrorBoundary from '../../components/common/ErrorBoundary'
import TransactionVolumeChart, { PERIODS } from './components/TransactionVolumeChart'
import CycleBenchmarksPanel from './components/CycleBenchmarksPanel'
import MetricDetailsModal from './components/MetricDetailsModal'
import { useMetricsQuery, useVolumeChartQuery } from '../../hooks/queries/useTransactionsQuery'
import { buildVolumeChartData } from './utils/chartAggregation'

const EMPTY_PRIMARY_METRIC = {
  title: 'MTD',
  subtitle: 'Month to Date Volume',
  amount: '₹ 0.00',
  growth: '0%',
  target: '₹ 0.00',
  progress: 0,
  color: '#10B981',
  light: '#E4F8F1',
  icon: 'calendar',
  description: 'Total business volume recorded during the current month.',
}

const EMPTY_BENCHMARK_CARDS = [
  {
    title: 'FTP',
    subtitle: '1st Payout',
    amount: '₹ 0.00',
    growth: '0%',
    color: '#2878EA',
    light: '#E8F1FF',
    icon: 'wallet',
    description: 'First-time payout performance and transaction growth.',
  },
  {
    title: 'LMTD',
    subtitle: 'Last Month',
    amount: '₹ 0.00',
    growth: '0%',
    color: '#8B5CF6',
    light: '#F0E9FF',
    icon: 'calendar-clock',
    description: 'Business volume recorded during the previous month-to-date period.',
  },
  {
    title: 'YTD',
    subtitle: 'Year to Date',
    amount: '₹ 0.00',
    growth: '0%',
    color: '#F59E0B',
    light: '#FFF1D9',
    icon: 'trending',
    description: 'Total business volume recorded from the beginning of the year.',
  },
  {
    title: 'AVG TXN',
    subtitle: 'Per Batch',
    amount: '₹ 0.00',
    growth: '0%',
    color: '#10B981',
    light: '#E4F8F1',
    icon: 'currency',
    description: 'Average transaction value processed per settlement batch.',
  },
]

const EMPTY_TRANSACTION_STATUS = [
  { label: 'Successful', amount: '₹ 0.00', percentage: '0%', color: '#2878EA' },
  { label: 'Failed', amount: '₹ 0.00', percentage: '0%', color: '#8B5CF6' },
  { label: 'Pending', amount: '₹ 0.00', percentage: '0%', color: '#43C6A7' },
]

function DashboardIcon(type, size = 20, color = 'currentColor') {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }

  switch (type) {
    case 'wallet':
      return (
        <svg {...common}>
          <rect x="3" y="6" width="18" height="15" rx="3" />
          <path d="M3 9V6a3 3 0 0 1 3-3h12" />
          <path d="M17 13h4" />
          <circle cx="17" cy="13" r="0.8" fill={color} stroke="none" />
        </svg>
      )
    case 'calendar':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="16" rx="2.5" />
          <path d="M7 3v4M17 3v4M3 10h18" />
          <path d="M8 14h2M14 14h2M8 17h2M14 17h2" />
        </svg>
      )
    case 'calendar-clock':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="16" height="16" rx="2.5" />
          <path d="M7 2v4M15 2v4M3 9h16" />
          <circle cx="17.5" cy="17.5" r="4.5" fill="white" />
          <path d="M17.5 15v2.5l1.5 1" />
        </svg>
      )
    case 'trending':
      return (
        <svg {...common}>
          <path d="M3 17l6-6 4 3 8-9" />
          <path d="M14 5h7v7" />
        </svg>
      )
    case 'currency':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9 8h6M9 11.5h6M13.5 11.5c0 2.5-4.5 2.5-4.5 2.5l5 4" />
        </svg>
      )
    case 'analytics':
      return (
        <svg {...common}>
          <path d="M3 17l6-6 4 3 8-9" />
          <path d="M14 5h7v7" />
          <path d="M4 21h16" />
          <path d="M5 21v-3M10 21v-5M15 21v-3M20 21v-7" />
        </svg>
      )
    default:
      return null
  }
}

function TransactionStatusStrip({ statusRows = EMPTY_TRANSACTION_STATUS, successRate = '0%', growthDelta = '0%' }) {
  const successPct = parseFloat(String(statusRows[0]?.percentage || '0')) || 0
  const failedPct = parseFloat(String(statusRows[1]?.percentage || '0')) || 0
  const hasAny = successPct > 0 || failedPct > 0 || (parseFloat(String(statusRows[2]?.percentage || '0')) || 0) > 0
  const ringBackground = hasAny
    ? `conic-gradient(#2878EA 0% ${successPct}%, #8B5CF6 ${successPct}% ${successPct + failedPct}%, #43C6A7 ${successPct + failedPct}% 100%)`
    : 'conic-gradient(#E2E8F0 0% 100%)'

  return (
    <div className="grid grid-cols-1 items-center gap-3 border-t border-slate-100 dark:border-borderSubtle pt-3 sm:grid-cols-[112px_minmax(0,1fr)_112px] sm:gap-3">
      {/* Donut Ring matching original colors (#2878EA, #8B5CF6, #43C6A7) */}
      <div className="flex justify-center sm:border-r sm:border-slate-200 dark:sm:border-borderSubtle sm:pr-3">
        <div
          className="relative h-[96px] w-[96px] shrink-0 rounded-full"
          style={{
            background: ringBackground,
          }}
        >
          <div className="absolute inset-[11px] flex flex-col items-center justify-center rounded-full bg-white dark:bg-surface">
            <span className="text-[20px] font-bold leading-6 text-slate-800 dark:text-inkPrimary tabular-nums">
              {successRate}
            </span>
            <span className="text-[9px] font-medium text-slate-500 dark:text-inkMuted">
              Success Rate
            </span>
          </div>
        </div>
      </div>

      {/* Status Breakdown Rows */}
      <div className="space-y-2">
        {statusRows.map((item) => (
          <div
            key={item.label}
            className="grid grid-cols-[10px_minmax(0,1fr)_auto_auto] items-center gap-1.5"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-[11px] text-slate-600 dark:text-inkSecondary">{item.label}</span>
            <span className="whitespace-nowrap text-[11px] font-semibold text-slate-800 dark:text-inkPrimary tabular-nums">
              {item.amount}
            </span>
            <span className="w-8 text-right text-[10px] text-slate-500 dark:text-inkMuted tabular-nums">
              {item.percentage}
            </span>
          </div>
        ))}
      </div>

      {/* Growth Delta + Mini Bars */}
      <div className="flex items-center justify-center gap-2 border-t border-slate-200 dark:border-borderSubtle pt-2 sm:h-full sm:flex-col sm:items-start sm:justify-center sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50">
          {DashboardIcon('trending', 17, '#10A878')}
        </div>
        <div>
          <p className="text-[19px] font-bold leading-5 text-green-700">{growthDelta}</p>
          <p className="mt-0.5 whitespace-nowrap text-[9px] text-slate-500 dark:text-inkMuted">
            vs previous period
          </p>
        </div>
        <div className="hidden h-6 items-end gap-1 sm:flex">
          {[20, 30, 42, 38, 58, 72, 88].map((value, index) => (
            <span
              key={index}
              className="w-1.5 rounded-t-sm bg-blue-300"
              style={{ height: `${value}%` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function SummaryContent() {
  const [period, setPeriod] = useState('30 Days')
  const [selectedMetric, setSelectedMetric] = useState(null)
  const { data: metricsData } = useMetricsQuery()
  const { data: volumeRes, isLoading: isChartLoading } = useVolumeChartQuery(period)

  const primaryMetric = metricsData?.primaryMetric || EMPTY_PRIMARY_METRIC
  const benchmarkCards = Array.isArray(metricsData?.benchmarks) && metricsData.benchmarks.length > 0
    ? metricsData.benchmarks
    : EMPTY_BENCHMARK_CARDS
  const statusRows = Array.isArray(metricsData?.transactionStatus) && metricsData.transactionStatus.length > 0
    ? metricsData.transactionStatus
    : EMPTY_TRANSACTION_STATUS
  const successRate = metricsData?.successRate || '0%'
  const growthDelta = metricsData?.growthDelta || '0%'

  const chartData = useMemo(() => {
    if (metricsData?.chartData?.[period]?.points?.length > 0) {
      return metricsData.chartData
    }
    const items = Array.isArray(volumeRes?.items) ? volumeRes.items : []
    return {
      [period]: buildVolumeChartData(items, period),
    }
  }, [metricsData?.chartData, volumeRes?.items, period])

  return (
    <section
      className="rounded-[22px] border border-blue-100/80 bg-gradient-to-br from-[#F5F8FF] via-[#F0F4FF] to-[#EEF3FF] p-3.5 shadow-[0_6px_22px_rgba(72,111,190,0.08)] sm:p-4 dark:border-borderDefault dark:from-[#0F1E3D] dark:via-[#0F1E3D] dark:to-[#132447]"
      style={{
        fontFamily:
          "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Top Header Row */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-[13px] bg-[#DDE9FF] dark:bg-brandTint">
            {DashboardIcon('analytics', 29, '#1769E8')}
          </div>
          <div>
            <h2 className="text-[20px] font-bold tracking-tight text-slate-900 dark:text-inkPrimary">
              Summary
            </h2>
            <p className="text-[12px] text-slate-600 dark:text-inkSecondary">
              Financial performance at a glance
            </p>
          </div>
        </div>

        <span className="text-[11.5px] font-medium text-slate-500 dark:text-inkMuted">
          NYRO Settlement Telemetry · Live Sync
        </span>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 items-stretch gap-3.5 xl:grid-cols-[minmax(0,1.75fr)_minmax(310px,0.95fr)]">
        {/* Left Card: Transaction Volume Chart + Status Breakdown */}
        <div className="min-w-0 rounded-[18px] border border-slate-200/70 bg-white/90 p-3.5 shadow-[0_2px_9px_rgba(50,80,140,0.035)] sm:p-4 dark:border-borderDefault dark:bg-surface flex flex-col justify-between">
          <div>
            <div className="mb-2.5 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-[14px] font-bold text-slate-900 dark:text-inkPrimary">
                  Transaction Volume
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-inkMuted mt-0.5">
                  Hover or click any data point on the curve to inspect daily settlement volume
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-0.5 rounded-full border border-slate-200 bg-slate-50 p-1 dark:border-borderDefault dark:bg-subtle">
                {PERIODS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setPeriod(item)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition cursor-pointer ${period === item
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-white dark:text-inkSecondary dark:hover:bg-surface'
                      }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <TransactionVolumeChart
              period={period}
              chartData={chartData}
              isLoading={isChartLoading}
            />
          </div>

          <div className="mt-2.5">
            <TransactionStatusStrip
              statusRows={statusRows}
              successRate={successRate}
              growthDelta={growthDelta}
            />
          </div>
        </div>

        {/* Right Panel: Cycle Benchmarks */}
        <CycleBenchmarksPanel
          primaryMetric={primaryMetric}
          benchmarks={benchmarkCards}
          onSelectMetric={setSelectedMetric}
          renderIcon={DashboardIcon}
        />
      </div>

      <MetricDetailsModal
        item={selectedMetric}
        onClose={() => setSelectedMetric(null)}
        renderIcon={DashboardIcon}
      />
    </section>
  )
}

export default function MetricsSection() {
  return (
    <ErrorBoundary>
      <SummaryContent />
    </ErrorBoundary>
  )
}