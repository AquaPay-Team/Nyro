
import { useState } from 'react'
import ErrorBoundary from '../../components/common/ErrorBoundary'

const periods = ['7 Days', '30 Days', '90 Days', '1 Year']

const chartData = {
  '7 Days': {
    values: [32, 42, 38, 51, 43, 58, 53, 69, 62, 82],
    labels: ['24 Apr', '25 Apr', '26 Apr', '27 Apr', '28 Apr', '29 Apr', '30 Apr'],
  },
  '30 Days': {
    values: [33, 42, 38, 50, 42, 53, 47, 59, 54, 75],
    labels: ['1 Apr', '7 Apr', '14 Apr', '21 Apr', '30 Apr'],
  },
  '90 Days': {
    values: [28, 35, 42, 38, 49, 56, 51, 66, 72, 85],
    labels: ['Feb', 'Mar', 'Apr'],
  },
  '1 Year': {
    values: [25, 32, 40, 36, 48, 55, 50, 64, 72, 85],
    labels: ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov', 'Dec'],
  },
}

const metricCards = [
  {
    title: 'FTP',
    subtitle: 'First-time Payout',
    amount: '₹ 1,25,000',
    growth: '8.2%',
    color: '#2878EA',
    light: '#E8F1FF',
    icon: 'wallet',
    values: [20, 28, 24, 39, 33, 48, 43, 58, 54, 70],
    description: 'First-time payout performance and transaction growth.',
  },
  {
    title: 'MTD',
    subtitle: 'Month to Date',
    amount: '₹ 8,45,000',
    growth: '11.3%',
    color: '#10B981',
    light: '#E4F8F1',
    icon: 'calendar',
    values: [22, 30, 25, 42, 37, 49, 44, 58, 54, 72],
    description: 'Total business volume recorded during the current month.',
  },
  {
    title: 'LMTD',
    subtitle: 'Last Month to Date',
    amount: '₹ 7,80,000',
    growth: '6.7%',
    color: '#8B5CF6',
    light: '#F0E9FF',
    icon: 'calendar-clock',
    values: [20, 27, 23, 39, 34, 47, 42, 57, 52, 68],
    description: 'Business volume recorded during the previous month-to-date period.',
  },
  {
    title: 'YTD',
    subtitle: 'Year to Date',
    amount: '₹ 45,20,000',
    growth: '14.8%',
    color: '#F59E0B',
    light: '#FFF1D9',
    icon: 'trending',
    values: [18, 27, 22, 40, 35, 49, 45, 61, 56, 75],
    description: 'Total business volume recorded from the beginning of the year.',
  },
]

const transactionStatus = [
  { label: 'Successful', amount: '₹ 6,80,000', percentage: '68%', color: '#2878EA' },
  { label: 'Failed', amount: '₹ 1,45,000', percentage: '14%', color: '#8B5CF6' },
  { label: 'Pending', amount: '₹ 1,10,000', percentage: '18%', color: '#43C6A7' },
]

function DashboardIcon({ type, size = 24, color = 'currentColor' }) {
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

function MiniChart({ values, color }) {
  const width = 90
  const height = 28
  const max = Math.max(...values)
  const min = Math.min(...values)

  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * width
    const y = height - 4 - ((value - min) / (max - min || 1)) * 19
    return `${x},${y}`
  })

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="block h-7 w-full">
      <polyline
        points={points.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={width}
        cy={height - 4 - ((values[values.length - 1] - min) / (max - min || 1)) * 19}
        r="2.5"
        fill={color}
      />
    </svg>
  )
}

function MetricCard({ item, onViewDetails }) {
  return (
    <div
      className="flex min-w-0 flex-col overflow-hidden rounded-[16px] border border-slate-200/70 bg-white/90 px-3 py-2.5 shadow-[0_2px_9px_rgba(50,80,140,0.035)] transition duration-200 hover:shadow-md"
      style={{ borderLeft: `3px solid ${item.color}70` }}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: item.light }}
        >
          <DashboardIcon type={item.icon} size={21} color={item.color} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <h4 className="text-[13px] font-bold text-slate-800">
              {item.title}
            </h4>

            <span className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold leading-4 text-emerald-700">
              <span>↑</span>
              {item.growth}
            </span>
          </div>

          <p className="mt-0.5 truncate text-[10px] text-slate-500">
            {item.subtitle}
          </p>

          <p className="mt-0.5 text-[15px] font-bold leading-5 tracking-tight text-slate-800">
            {item.amount}
          </p>
        </div>
      </div>

      <div className="mt-1.5 flex min-w-0 items-center justify-between gap-2 border-t border-slate-100 pt-1.5">
        <button
          type="button"
          onClick={() => onViewDetails(item)}
          className="shrink-0 rounded-md py-0.5 text-[10px] font-semibold transition hover:underline"
          style={{ color: item.color }}
        >
          View Details →
        </button>

        <div className="w-[76px] min-w-0 shrink-0">
          <MiniChart values={item.values} color={item.color} />
        </div>
      </div>
    </div>
  )
}

function MetricDetailsModal({ item, onClose }) {
  if (!item) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="metric-details-title"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div
          className="flex items-center justify-between gap-3 p-4"
          style={{ backgroundColor: item.light }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white">
              <DashboardIcon type={item.icon} size={22} color={item.color} />
            </div>
            <div className="min-w-0">
              <h3 id="metric-details-title" className="text-sm font-bold text-slate-900">
                {item.title} Details
              </h3>
              <p className="text-xs text-slate-600">{item.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/80 text-lg text-slate-600 hover:bg-white"
          >
            ×
          </button>
        </div>

        <div className="space-y-4 p-4">
          <div>
            <p className="text-xs text-slate-500">Total Amount</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{item.amount}</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Growth</p>
              <p className="mt-1 text-lg font-bold text-emerald-600">↑ {item.growth}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Period</p>
              <p className="mt-1 text-sm font-bold text-slate-800">{item.subtitle}</p>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold text-slate-800">Performance Trend</p>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <MiniChart values={item.values} color={item.color} />
            </div>
          </div>

          <p className="text-xs leading-relaxed text-slate-500">{item.description}</p>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl py-2.5 text-sm font-semibold text-white hover:opacity-90"
            style={{ backgroundColor: item.color }}
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  )
}

function TransactionChart({ period }) {
  const values = chartData[period].values
  const labels = chartData[period].labels

  const width = 650
  const height = 215
  const left = 54
  const right = 28
  const top = 14
  const bottom = 34

  const chartWidth = width - left - right
  const chartHeight = height - top - bottom
  const maxValue = 100

  const points = values.map((value, index) => ({
    x: left + (index / (values.length - 1)) * chartWidth,
    y: top + ((maxValue - value) / maxValue) * chartHeight,
    value,
  }))

  const linePath = points
    .map((point, index) => {
      if (index === 0) return `M ${point.x} ${point.y}`

      const previous = points[index - 1]
      const middleX = (previous.x + point.x) / 2

      return `C ${middleX} ${previous.y}, ${middleX} ${point.y}, ${point.x} ${point.y}`
    })
    .join(' ')

  const areaPath = `${linePath} L ${points[points.length - 1].x} ${top + chartHeight} L ${left} ${top + chartHeight} Z`

  const activePoint = points[points.length - 2]
  const yLabels = ['100K', '75K', '50K', '25K', '0']

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="block h-auto w-full"
        role="img"
        aria-label={`Transaction volume for ${period}`}
      >
        <defs>
          <linearGradient id="nyroChartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2878EA" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#2878EA" stopOpacity="0.015" />
          </linearGradient>
        </defs>

        {yLabels.map((label, index) => {
          const y = top + (index / 4) * chartHeight

          return (
            <g key={label}>
              <text x="2" y={y + 4} fill="#64748B" fontSize="12">
                {label}
              </text>
              <line
                x1={left}
                y1={y}
                x2={width - right}
                y2={y}
                stroke="#E7ECF4"
                strokeWidth="1"
              />
            </g>
          )
        })}

        {labels.map((label, index) => {
          const x = left + (index / (labels.length - 1)) * chartWidth
          return (
            <line
              key={label}
              x1={x}
              y1={top}
              x2={x}
              y2={top + chartHeight}
              stroke="#EEF1F7"
              strokeWidth="1"
            />
          )
        })}

        <path d={areaPath} fill="url(#nyroChartGradient)" />

        <path
          d={linePath}
          fill="none"
          stroke="#2878EA"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <line
          x1={activePoint.x}
          y1={activePoint.y}
          x2={activePoint.x}
          y2={top + chartHeight}
          stroke="#2878EA"
          strokeDasharray="5 5"
          strokeOpacity="0.55"
        />

        {points.map((point, index) => (
          <circle
            key={index}
            cx={point.x}
            cy={point.y}
            r={index === points.length - 2 ? 6 : 3}
            fill={index === points.length - 2 ? '#FFFFFF' : '#2878EA'}
            stroke="#2878EA"
            strokeWidth={index === points.length - 2 ? 3 : 1}
          >
            <title>{`₹ ${point.value},000`}</title>
          </circle>
        ))}

        <rect
          x={Math.min(Math.max(activePoint.x - 55, left), width - 100)}
          y={Math.max(activePoint.y - 43, 0)}
          width="86"
          height="27"
          rx="8"
          fill="#1559C8"
        />

        <text
          x={Math.min(Math.max(activePoint.x - 12, left + 43), width - 57)}
          y={Math.max(activePoint.y - 25, 18)}
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill="#FFFFFF"
        >
          ₹ 75,250
        </text>

        {labels.map((label, index) => {
          const x = left + (index / (labels.length - 1)) * chartWidth
          const isFirst = index === 0
          const isLast = index === labels.length - 1

          return (
            <text
              key={label}
              x={isFirst ? x + 3 : isLast ? x - 3 : x}
              y={height - 7}
              textAnchor={isFirst ? 'start' : isLast ? 'end' : 'middle'}
              fill="#64748B"
              fontSize="11"
            >
              {label}
            </text>
          )
        })}
      </svg>
    </div>
  )
}

function TransactionStatus() {
  return (
    <div className="grid grid-cols-1 items-center gap-3 border-t border-slate-100 pt-3 sm:grid-cols-[112px_minmax(0,1fr)_112px] sm:gap-3">
      <div className="flex justify-center sm:border-r sm:border-slate-200 sm:pr-3">
        <div
          className="relative h-[96px] w-[96px] shrink-0 rounded-full"
          style={{
            background:
              'conic-gradient(#2878EA 0% 68%, #8B5CF6 68% 82%, #43C6A7 82% 100%)',
          }}
        >
          <div className="absolute inset-[11px] flex flex-col items-center justify-center rounded-full bg-white">
            <span className="text-[20px] font-bold leading-6 text-slate-800">68%</span>
            <span className="text-[9px] font-medium text-slate-500">Success Rate</span>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {transactionStatus.map((item) => (
          <div
            key={item.label}
            className="grid grid-cols-[10px_minmax(0,1fr)_auto_auto] items-center gap-1.5"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-[11px] text-slate-600">{item.label}</span>
            <span className="whitespace-nowrap text-[11px] font-semibold text-slate-800">
              {item.amount}
            </span>
            <span className="w-8 text-right text-[10px] text-slate-500">
              {item.percentage}
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-center gap-2 border-t border-slate-200 pt-2 sm:h-full sm:flex-col sm:items-start sm:justify-center sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50">
          <DashboardIcon type="trending" size={17} color="#10A878" />
        </div>
        <div>
          <p className="text-[19px] font-bold leading-5 text-green-700">+12.5%</p>
          <p className="mt-0.5 whitespace-nowrap text-[9px] text-slate-500">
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

  return (
    <section
      className="rounded-[22px] border border-blue-100/80 bg-gradient-to-br from-[#F5F8FF] via-[#F0F4FF] to-[#EEF3FF] p-3.5 shadow-[0_6px_22px_rgba(72,111,190,0.08)] sm:p-4"
      style={{
        fontFamily:
          "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div className="mb-3.5 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-[13px] bg-[#DDE9FF]">
          <DashboardIcon type="analytics" size={29} color="#1769E8" />
        </div>

        <div>
          <h2 className="text-[20px] font-bold tracking-tight text-slate-900">
            Summary
          </h2>
          <p className="text-[12px] text-slate-600">
            Financial performance at a glance
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-3.5 xl:grid-cols-[minmax(0,1.85fr)_minmax(260px,0.95fr)]">
        <div className="min-w-0 rounded-[18px] border border-slate-200/70 bg-white/90 p-3.5 shadow-[0_2px_9px_rgba(50,80,140,0.035)] sm:p-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[14px] font-bold text-slate-900">
              Transaction Volume
            </h3>

            <div className="flex flex-wrap items-center gap-0.5 rounded-full border border-slate-200 bg-slate-50 p-1">
              {periods.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPeriod(item)}
                  className={`rounded-full px-2 py-1 text-[9px] font-semibold transition sm:px-2.5 ${
                    period === item
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <TransactionChart period={period} />

          <div className="mt-2.5">
            <TransactionStatus />
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-1 content-start gap-2 xl:grid-cols-1">
          {metricCards.map((item) => (
            <MetricCard
              key={item.title}
              item={item}
              onViewDetails={setSelectedMetric}
            />
          ))}
        </div>
      </div>

      <MetricDetailsModal
        item={selectedMetric}
        onClose={() => setSelectedMetric(null)}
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
