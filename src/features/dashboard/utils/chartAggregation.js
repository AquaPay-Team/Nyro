/**
 * Formats a Date object as YYYY-MM-DD in local time.
 */
function toIsoDate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatShortDate(date) {
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}

function formatMonthLabel(date) {
  return date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
}

function formatCompactAmount(val) {
  return Number(val || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })
}

/**
 * Returns { fromDate, toDate } for the selected chart period.
 */
export function getPeriodDateRange(period) {
  const now = new Date()
  const toDate = toIsoDate(now)
  const start = new Date(now)

  if (period === '7 Days') {
    start.setDate(now.getDate() - 6)
  } else if (period === '30 Days') {
    start.setDate(now.getDate() - 29)
  } else if (period === '90 Days') {
    start.setDate(now.getDate() - 89)
  } else {
    start.setMonth(now.getMonth() - 11, 1)
  }

  return { fromDate: toIsoDate(start), toDate }
}

/**
 * Safely parses dates in DD/MM/YY, DD/MM/YYYY, DD-MM-YYYY, DD-MM-YY, YYYY-MM-DD formats.
 */
function parseRowDate(item) {
  const raw = String(
    item?.date || item?.created_at || item?.createdAt || item?.timestamp || ''
  )
    .trim()
    .split(/[\sT]+/)[0]

  if (!raw) return null

  // YYYY-MM-DD or YYYY/MM/DD
  let m = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/)
  if (m) {
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  }

  // DD/MM/YYYY or DD-MM-YYYY
  m = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/)
  if (m) {
    return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]))
  }

  // DD/MM/YY or DD-MM-YY (e.g., 24/12/26 -> 2026-12-24)
  m = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2})$/)
  if (m) {
    return new Date(2000 + Number(m[3]), Number(m[2]) - 1, Number(m[1]))
  }

  const parsed = new Date(raw)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

/**
 * Picks up to `maxLabels` evenly spaced labels for the X-axis.
 */
function pickXLabels(points, maxLabels = 6) {
  if (points.length <= maxLabels) return points.map((p) => p.shortLabel || p.label)
  const step = (points.length - 1) / (maxLabels - 1)
  const result = []
  for (let i = 0; i < maxLabels; i += 1) {
    const idx = Math.round(i * step)
    result.push(points[idx].shortLabel || points[idx].label)
  }
  return result
}

/**
 * Aggregates ONLY Successful transactions into chart-ready { points, xLabels }.
 */
export function buildVolumeChartData(items = [], period = '30 Days') {
  const successItems = items.filter((item) => {
    const s = String(item?.status || '').trim().toLowerCase()
    return s === 'success' || s === 'completed' || s === 'txn'
  })

  if (successItems.length === 0) {
    return { points: [], xLabels: [] }
  }

  const now = new Date()

  // 1 Year -> 12 monthly buckets
  if (period === '1 Year') {
    const buckets = []
    const bucketMap = new Map()

    for (let i = 11; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const entry = {
        key,
        label: formatMonthLabel(d),
        shortLabel: d.toLocaleDateString('en-IN', { month: 'short' }),
        value: 0,
      }
      buckets.push(entry)
      bucketMap.set(key, entry)
    }

    successItems.forEach((item) => {
      const d = parseRowDate(item)
      if (!d) return
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const target = bucketMap.get(key)
      if (target) {
        target.value += Number(String(item.amount || 0).replace(/,/g, '')) || 0
      }
    })

    const points = buckets.map((b) => ({
      value: Number(b.value.toFixed(2)),
      amount: formatCompactAmount(b.value),
      label: b.label,
      shortLabel: b.shortLabel,
    }))

    return { points, xLabels: pickXLabels(points, 6) }
  }

  // 7 Days / 30 Days / 90 Days -> daily buckets
  const totalDays = period === '7 Days' ? 7 : period === '30 Days' ? 30 : 90
  const buckets = []
  const bucketMap = new Map()

  for (let i = totalDays - 1; i >= 0; i -= 1) {
    const d = new Date(now)
    d.setDate(now.getDate() - i)
    const key = toIsoDate(d)
    const entry = {
      key,
      label: formatShortDate(d),
      shortLabel: formatShortDate(d),
      value: 0,
    }
    buckets.push(entry)
    bucketMap.set(key, entry)
  }

  successItems.forEach((item) => {
    const d = parseRowDate(item)
    if (!d) return
    const key = toIsoDate(d)
    const target = bucketMap.get(key)
    if (target) {
      target.value += Number(String(item.amount || 0).replace(/,/g, '')) || 0
    }
  })

  const points = buckets.map((b) => ({
    value: Number(b.value.toFixed(2)),
    amount: formatCompactAmount(b.value),
    label: b.label,
    shortLabel: b.shortLabel,
  }))

  const maxLabels = period === '7 Days' ? 7 : 6
  return { points, xLabels: pickXLabels(points, maxLabels) }
}