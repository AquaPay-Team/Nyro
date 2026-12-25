import { useState, useEffect, useMemo, useRef } from 'react'

export const PERIODS = ['7 Days', '30 Days', '90 Days', '1 Year']

function formatAxisLabel(num) {
  if (num >= 10000000) return `${(num / 10000000).toFixed(1)}Cr`
  if (num >= 100000) return `${(num / 100000).toFixed(1)}L`
  if (num >= 1000) return `${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}K`
  return String(Math.round(num))
}

function formatFullRupee(num) {
  return `₹${Number(num || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })}`
}

export default function TransactionVolumeChart({ period, chartData = {}, isLoading = false }) {
  const dataset = chartData?.[period] || { points: [], xLabels: [] }
  const dataPoints = useMemo(
    () => (Array.isArray(dataset.points) ? dataset.points : []),
    [dataset.points]
  )
  const labels = Array.isArray(dataset.xLabels) ? dataset.xLabels : []

  const [hoveredIndex, setHoveredIndex] = useState(null)
  const [pinnedIndex, setPinnedIndex] = useState(null)
  const svgRef = useRef(null)

  useEffect(() => {
    setHoveredIndex(null)
    setPinnedIndex(null)
  }, [period])

  const stats = useMemo(() => {
    let total = 0
    let peakVal = 0
    let peakLabel = '—'
    let peakIndex = Math.max(dataPoints.length - 1, 0)

    dataPoints.forEach((p, idx) => {
      const v = Number(p.value) || 0
      total += v
      if (v > peakVal) {
        peakVal = v
        peakLabel = p.label || '—'
        peakIndex = idx
      }
    })

    return { total, peakVal, peakLabel, peakIndex }
  }, [dataPoints])

  if (isLoading) {
    return (
      <div className="w-full space-y-3">
        <div className="grid grid-cols-3 gap-2.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[52px] rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
        <div className="h-[195px] w-full rounded-xl border border-slate-200/70 bg-slate-50/70 animate-pulse" />
      </div>
    )
  }

  if (dataPoints.length === 0 || stats.total === 0) {
    return (
      <div className="w-full h-[220px] flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-center px-4">
        <p className="text-[12.5px] font-semibold text-slate-700">
          No successful volume recorded for {period}
        </p>
        <p className="text-[11px] text-slate-400 mt-1">
          Settled transactions will appear here automatically.
        </p>
      </div>
    )
  }

  const maxValue = Math.max(stats.peakVal, 100)
  const activeIndex = hoveredIndex ?? pinnedIndex ?? stats.peakIndex
  const activePoint = dataPoints[Math.min(activeIndex, dataPoints.length - 1)]

  const width = 660
  const height = 200
  const left = 48
  const right = 18
  const top = 22
  const bottom = 28

  const chartWidth = width - left - right
  const chartHeight = height - top - bottom
  const divisor = Math.max(dataPoints.length - 1, 1)

  const coords = dataPoints.map((item, index) => ({
    ...item,
    x: left + (index / divisor) * chartWidth,
    y: top + ((maxValue - (Number(item.value) || 0)) / maxValue) * chartHeight,
  }))

  const linePath = coords
    .map((pt, idx) => {
      if (idx === 0) return `M ${pt.x} ${pt.y}`
      const prev = coords[idx - 1]
      const midX = (prev.x + pt.x) / 2
      return `C ${midX} ${prev.y}, ${midX} ${pt.y}, ${pt.x} ${pt.y}`
    })
    .join(' ')

  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${top + chartHeight} L ${left} ${top + chartHeight} Z`
  const current = coords[Math.min(activeIndex, coords.length - 1)]

  const handlePointer = (clientX) => {
    if (!svgRef.current) return null
    const rect = svgRef.current.getBoundingClientRect()
    if (!rect.width) return null
    const svgX = ((clientX - rect.left) / rect.width) * width
    let nearestIdx = 0
    let nearestDist = Infinity
    coords.forEach((pt, idx) => {
      const dist = Math.abs(svgX - pt.x)
      if (dist < nearestDist) {
        nearestDist = dist
        nearestIdx = idx
      }
    })
    setHoveredIndex(nearestIdx)
    return nearestIdx
  }

  const yTicks = [maxValue, maxValue * 0.5, 0]

  return (
    <div className="w-full space-y-2.5 select-none">
      {/* Clean Top Metrics Row */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2">
          <p className="text-[10px] font-medium text-slate-500">Total Volume</p>
          <p className="text-[13px] font-bold text-slate-900 tabular-nums truncate">
            {formatFullRupee(stats.total)}
          </p>
        </div>
        <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-2">
          <p className="text-[10px] font-medium text-blue-600">Peak · {stats.peakLabel}</p>
          <p className="text-[13px] font-bold text-blue-700 tabular-nums truncate">
            {formatFullRupee(stats.peakVal)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2">
          <p className="text-[10px] font-medium text-slate-500">{activePoint?.label}</p>
          <p className="text-[13px] font-bold text-slate-900 tabular-nums truncate">
            {formatFullRupee(activePoint?.value)}
          </p>
        </div>
      </div>

      {/* Sleek Smooth Area Chart */}
      <div className="w-full overflow-hidden rounded-xl border border-slate-200/70 bg-white p-1.5">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="block h-auto w-full cursor-crosshair"
          role="img"
          aria-label={`Transaction volume for ${period}`}
          onMouseMove={(e) => handlePointer(e.clientX)}
          onMouseLeave={() => setHoveredIndex(null)}
          onClick={(e) => {
            const idx = handlePointer(e.clientX)
            if (idx !== null) setPinnedIndex(idx)
          }}
        >
          <defs>
            <linearGradient id="cleanAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Subtle Horizontal Gridlines */}
          {yTicks.map((tick, idx) => {
            const y = top + (idx / (yTicks.length - 1)) * chartHeight
            return (
              <g key={`y-${idx}`}>
                <text
                  x={left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="#94A3B8"
                  fontSize="10.5"
                  fontWeight="500"
                >
                  {formatAxisLabel(tick)}
                </text>
                <line
                  x1={left}
                  y1={y}
                  x2={width - right}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                  strokeDasharray={idx === yTicks.length - 1 ? undefined : '4 4'}
                />
              </g>
            )
          })}

          {/* Area Fill & Crisp Line */}
          <path d={areaPath} fill="url(#cleanAreaFill)" />
          <path
            d={linePath}
            fill="none"
            stroke="#2563EB"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Vertical Hover Indicator */}
          <line
            x1={current.x}
            y1={top}
            x2={current.x}
            y2={top + chartHeight}
            stroke="#2563EB"
            strokeWidth="1"
            strokeDasharray="3 3"
            strokeOpacity="0.45"
          />

          {/* Active Point Dot */}
          <circle cx={current.x} cy={current.y} r="9" fill="#2563EB" fillOpacity="0.12" />
          <circle
            cx={current.x}
            cy={current.y}
            r="4.5"
            fill="#FFFFFF"
            stroke="#2563EB"
            strokeWidth="2.5"
          />

          {/* X-Axis Labels */}
          {labels.map((label, index) => {
            const x = left + (index / Math.max(labels.length - 1, 1)) * chartWidth
            const isFirst = index === 0
            const isLast = index === labels.length - 1
            return (
              <text
                key={`x-${index}-${label}`}
                x={isFirst ? x + 2 : isLast ? x - 2 : x}
                y={height - 6}
                textAnchor={isFirst ? 'start' : isLast ? 'end' : 'middle'}
                fill="#64748B"
                fontSize="10.5"
                fontWeight="500"
              >
                {label}
              </text>
            )
          })}
        </svg>
      </div>
    </div>
  )
}