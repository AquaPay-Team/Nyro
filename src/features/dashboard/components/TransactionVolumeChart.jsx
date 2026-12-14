import { useState, useRef, useEffect } from 'react'

export const PERIODS = ['7 Days', '30 Days', '90 Days', '1 Year']

export default function TransactionVolumeChart({ period, chartData = {} }) {
  const dataset = chartData?.[period] || { points: [], xLabels: [] }
  const dataPoints = Array.isArray(dataset.points) ? dataset.points : []
  const labels = Array.isArray(dataset.xLabels) ? dataset.xLabels : []

  const defaultIndex = Math.max(dataPoints.length - 1, 0)
  const [hoveredIndex, setHoveredIndex] = useState(null)
  const [pinnedIndex, setPinnedIndex] = useState(null)
  const svgRef = useRef(null)

  useEffect(() => {
    setHoveredIndex(null)
    setPinnedIndex(null)
  }, [period])

  const width = 660
  const height = 225
  const left = 52
  const right = 24
  const top = 26
  const bottom = 32

  const chartWidth = width - left - right
  const chartHeight = height - top - bottom
  const yLabels = ['100K', '75K', '50K', '25K', '0']

  if (dataPoints.length === 0) {
    return (
      <div className="w-full h-[215px] flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-borderDefault bg-slate-50/60 dark:bg-subtle/30 text-center px-4">
        <p className="text-[12.5px] font-semibold text-slate-600 dark:text-inkSecondary">
          No telemetry volume recorded for {period}
        </p>
        <p className="text-[11px] text-slate-400 dark:text-inkMuted mt-1">
          Daily settlement points will appear automatically once transactions are processed.
        </p>
      </div>
    )
  }

  const maxValue = Math.max(...dataPoints.map((d) => Number(d.value) || 0), 100)
  const activeIndex = hoveredIndex ?? pinnedIndex ?? defaultIndex
  const divisor = Math.max(dataPoints.length - 1, 1)

  const points = dataPoints.map((item, index) => ({
    ...item,
    x: left + (index / divisor) * chartWidth,
    y: top + ((maxValue - (Number(item.value) || 0)) / maxValue) * chartHeight,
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
  const activePoint = points[Math.min(activeIndex, points.length - 1)]

  const updateHoveredFromPointer = (clientX) => {
    if (!svgRef.current) return null
    const rect = svgRef.current.getBoundingClientRect()
    if (!rect.width) return null
    const svgX = ((clientX - rect.left) / rect.width) * width
    let nearestIdx = 0
    let nearestDist = Infinity
    points.forEach((pt, idx) => {
      const dist = Math.abs(svgX - pt.x)
      if (dist < nearestDist) {
        nearestDist = dist
        nearestIdx = idx
      }
    })
    setHoveredIndex(nearestIdx)
    return nearestIdx
  }

  const tooltipW = 104
  const tooltipH = 30
  const tooltipX = Math.min(Math.max(activePoint.x - tooltipW / 2, left), width - right - tooltipW)
  const placeBelow = activePoint.y - tooltipH - 14 < 2
  const tooltipY = placeBelow ? activePoint.y + 14 : activePoint.y - tooltipH - 12

  return (
    <div className="w-full overflow-hidden select-none">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className="block h-auto w-full cursor-crosshair"
        role="img"
        aria-label={`Transaction volume for ${period}`}
        onMouseMove={(e) => updateHoveredFromPointer(e.clientX)}
        onMouseLeave={() => setHoveredIndex(null)}
        onTouchMove={(e) => {
          if (e.touches[0]) updateHoveredFromPointer(e.touches[0].clientX)
        }}
        onClick={(e) => {
          const idx = updateHoveredFromPointer(e.clientX)
          if (idx !== null) setPinnedIndex(idx)
        }}
      >
        <defs>
          <linearGradient id="nyroChartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2878EA" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#2878EA" stopOpacity="0.015" />
          </linearGradient>
          <filter id="nyroTooltipShadow" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#1559C8" floodOpacity="0.22" />
          </filter>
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
          const x = left + (index / Math.max(labels.length - 1, 1)) * chartWidth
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

        {points.map((point, index) => {
          const isActive = index === activeIndex
          return (
            <g
              key={index}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIndex(index)}
              onClick={(e) => {
                e.stopPropagation()
                setPinnedIndex(index)
                setHoveredIndex(index)
              }}
            >
              {isActive && (
                <circle cx={point.x} cy={point.y} r="10" fill="#2878EA" fillOpacity="0.14" />
              )}
              <circle
                cx={point.x}
                cy={point.y}
                r={isActive ? 6 : 3}
                fill={isActive ? '#FFFFFF' : '#2878EA'}
                stroke="#2878EA"
                strokeWidth={isActive ? 3 : 1}
              />
              <circle cx={point.x} cy={point.y} r="14" fill="transparent" />
            </g>
          )
        })}

        <g filter="url(#nyroTooltipShadow)" className="pointer-events-none">
          <rect
            x={tooltipX}
            y={tooltipY}
            width={tooltipW}
            height={tooltipH}
            rx="8"
            fill="#1559C8"
          />
          {!placeBelow && (
            <polygon
              points={`${Math.min(Math.max(activePoint.x - 5, tooltipX + 10), tooltipX + tooltipW - 15)},${tooltipY + tooltipH} ${Math.min(Math.max(activePoint.x + 5, tooltipX + 20), tooltipX + tooltipW - 5)},${tooltipY + tooltipH} ${Math.min(Math.max(activePoint.x, tooltipX + 15), tooltipX + tooltipW - 10)},${tooltipY + tooltipH + 5}`}
              fill="#1559C8"
            />
          )}
          <text
            x={tooltipX + tooltipW / 2}
            y={tooltipY + 13}
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill="#FFFFFF"
          >
            ₹ {activePoint.amount}
          </text>
          <text
            x={tooltipX + tooltipW / 2}
            y={tooltipY + 24}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="500"
            fill="#DCEAFF"
          >
            {activePoint.label}
          </text>
        </g>

        {labels.map((label, index) => {
          const x = left + (index / Math.max(labels.length - 1, 1)) * chartWidth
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
