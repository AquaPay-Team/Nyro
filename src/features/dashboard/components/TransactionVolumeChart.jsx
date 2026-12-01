import { useState, useRef, useEffect } from 'react'

export const PERIODS = ['7 Days', '30 Days', '90 Days', '1 Year']

export const CHART_DATA = {
  '7 Days': {
    points: [
      { value: 32, amount: '32,400', label: '24 Apr' },
      { value: 42, amount: '42,180', label: '25 Apr' },
      { value: 38, amount: '38,650', label: '25 Apr PM' },
      { value: 51, amount: '51,420', label: '26 Apr' },
      { value: 43, amount: '43,900', label: '27 Apr' },
      { value: 58, amount: '58,300', label: '27 Apr PM' },
      { value: 53, amount: '53,750', label: '28 Apr' },
      { value: 69, amount: '69,480', label: '29 Apr' },
      { value: 62, amount: '75,250', label: '29 Apr PM' },
      { value: 82, amount: '82,910', label: '30 Apr' },
    ],
    xLabels: ['24 Apr', '25 Apr', '26 Apr', '27 Apr', '28 Apr', '29 Apr', '30 Apr'],
  },
  '30 Days': {
    points: [
      { value: 33, amount: '33,200', label: '1 Apr' },
      { value: 42, amount: '42,640', label: '4 Apr' },
      { value: 38, amount: '38,150', label: '7 Apr' },
      { value: 50, amount: '50,490', label: '11 Apr' },
      { value: 42, amount: '42,880', label: '14 Apr' },
      { value: 53, amount: '53,920', label: '18 Apr' },
      { value: 47, amount: '47,310', label: '21 Apr' },
      { value: 59, amount: '59,840', label: '25 Apr' },
      { value: 54, amount: '75,250', label: '28 Apr' },
      { value: 75, amount: '79,400', label: '30 Apr' },
    ],
    xLabels: ['1 Apr', '7 Apr', '14 Apr', '21 Apr', '30 Apr'],
  },
  '90 Days': {
    points: [
      { value: 28, amount: '28,500', label: 'Feb W1' },
      { value: 35, amount: '35,200', label: 'Feb W3' },
      { value: 42, amount: '42,760', label: 'Mar W1' },
      { value: 38, amount: '38,910', label: 'Mar W2' },
      { value: 49, amount: '49,640', label: 'Mar W4' },
      { value: 56, amount: '56,380', label: 'Apr W1' },
      { value: 51, amount: '51,920', label: 'Apr W2' },
      { value: 66, amount: '66,450', label: 'Apr W3' },
      { value: 72, amount: '75,250', label: 'Apr W4' },
      { value: 85, amount: '85,120', label: '30 Apr' },
    ],
    xLabels: ['Feb', 'Mar', 'Apr'],
  },
  '1 Year': {
    points: [
      { value: 25, amount: '25,800', label: 'Jan' },
      { value: 32, amount: '32,450', label: 'Feb' },
      { value: 40, amount: '40,910', label: 'Mar' },
      { value: 36, amount: '36,700', label: 'Apr' },
      { value: 48, amount: '48,320', label: 'May' },
      { value: 55, amount: '55,900', label: 'Jul' },
      { value: 50, amount: '50,480', label: 'Sep' },
      { value: 64, amount: '64,750', label: 'Oct' },
      { value: 72, amount: '75,250', label: 'Nov' },
      { value: 85, amount: '85,640', label: 'Dec' },
    ],
    xLabels: ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov', 'Dec'],
  },
}

export default function TransactionVolumeChart({ period }) {
  const dataset = CHART_DATA[period] || CHART_DATA['30 Days']
  const dataPoints = dataset.points
  const labels = dataset.xLabels

  const defaultIndex = Math.max(dataPoints.length - 2, 0)
  const [hoveredIndex, setHoveredIndex] = useState(null)
  const [pinnedIndex, setPinnedIndex] = useState(null)
  const svgRef = useRef(null)

  useEffect(() => {
    setHoveredIndex(null)
    setPinnedIndex(null)
  }, [period])

  const activeIndex = hoveredIndex ?? pinnedIndex ?? defaultIndex

  const width = 660
  const height = 225
  const left = 52
  const right = 24
  const top = 26
  const bottom = 32

  const chartWidth = width - left - right
  const chartHeight = height - top - bottom
  const maxValue = 100

  const points = dataPoints.map((item, index) => ({
    ...item,
    x: left + (index / (dataPoints.length - 1)) * chartWidth,
    y: top + ((maxValue - item.value) / maxValue) * chartHeight,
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
  const yLabels = ['100K', '75K', '50K', '25K', '0']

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

  // Tooltip geometry keeping pill inside SVG bounds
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

        {/* Horizontal Y Grid Lines */}
        {yLabels.map((label, index) => {
          const y = top + (index / 4) * chartHeight
          return (
            <g key={label}>
              <text
                x="2"
                y={y + 4}
                fill="#64748B"
                fontSize="12"
              >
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

        {/* Vertical Grid Lines */}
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

        {/* Area Fill & Curve */}
        <path d={areaPath} fill="url(#nyroChartGradient)" />

        <path
          d={linePath}
          fill="none"
          stroke="#2878EA"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Dynamic Vertical Crosshair Line */}
        <line
          x1={activePoint.x}
          y1={activePoint.y}
          x2={activePoint.x}
          y2={top + chartHeight}
          stroke="#2878EA"
          strokeDasharray="5 5"
          strokeOpacity="0.55"
        />

        {/* Data Point Nodes */}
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
                <circle
                  cx={point.x}
                  cy={point.y}
                  r="10"
                  fill="#2878EA"
                  fillOpacity="0.14"
                />
              )}
              <circle
                cx={point.x}
                cy={point.y}
                r={isActive ? 6 : 3}
                fill={isActive ? '#FFFFFF' : '#2878EA'}
                stroke="#2878EA"
                strokeWidth={isActive ? 3 : 1}
              />
              {/* Invisible wider hit target for responsive pointer capture */}
              <circle cx={point.x} cy={point.y} r="14" fill="transparent" />
            </g>
          )
        })}

        {/* Dynamic Floating Tooltip Pill matching original #1559C8 */}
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

        {/* X Axis Labels */}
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
