const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/

/**
 * Escapes a single CSV cell and neutralizes Excel/Sheets formula injection.
 */
export function escapeCsvCell(value) {
  let str = String(value ?? '')
  if (FORMULA_PREFIX_RE.test(str)) {
    str = `'${str}`
  }
  return `"${str.replace(/"/g, '""')}"`
}

/**
 * Validates that a URL is either a root-relative path or uses http(s):.
 */
export function isSafeUrl(rawUrl, { allowRelative = true } = {}) {
  const value = String(rawUrl || '').trim()
  if (!value) return false
  if (allowRelative && value.startsWith('/') && !value.startsWith('//')) {
    return true
  }
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

/**
 * Export tabular rows as a downloadable CSV file.
 */
export function exportToCsv({ filename, headers, rows }) {
  const csv = [headers, ...rows]
    .map((r) => r.map((v) => escapeCsvCell(v)).join(','))
    .join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Derive 2-letter uppercase initials from a full name.
 */
export function getInitials(name, fallback = 'NY') {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return fallback
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
