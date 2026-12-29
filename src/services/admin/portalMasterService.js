import { tokenStorage } from '../../core/http/apiClient'

const OVERRIDES_STORAGE_KEY = 'nyro_portal_service_overrides'
const CACHE_STORAGE_KEY = 'nyro_portal_services_cache'
export const PORTAL_SERVICES_UPDATED_EVENT = 'nyro:portal-services-updated'

export const ALLOWED_PORTAL_SERVICE_IDS = [1, 2, 7, 8, 10, 13, 29, 34]
const ALLOWED_PORTAL_SERVICE_ID_SET = new Set(ALLOWED_PORTAL_SERVICE_IDS)
const PORTAL_SERVICE_ID_TO_CODE = Object.freeze({
  1: 'domesticrem',
  2: 'upipayout',
  7: 'bbps',
  8: 'creditcard',
  10: 'addmoney',
  13: 'creditcard-online',
  29: 'rupayqr',
  34: 'nixafinbbps',
})

let inflightListPromise = null

function cleanEnvValue(value) {
  return String(value || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
}

function resolvePortalMasterUrl() {
  const endpoint = cleanEnvValue(import.meta.env.VITE_PORTAL_MASTER_ENDPOINT)
  const baseUrl = cleanEnvValue(
    import.meta.env.VITE_PORTAL_BASE_URL ||
      import.meta.env.VITE_DIGIPHONE_BASE_URL ||
      import.meta.env.VITE_BBPS_BASE_URL,
  ).replace(/\/+$/, '')

  if (!endpoint) return ''
  if (/^https?:\/\//i.test(endpoint)) return endpoint
  if (!baseUrl) return ''
  const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`
  return `${baseUrl}${normalizedPath}`
}

function getPortalCredentials() {
  const url = resolvePortalMasterUrl()

  const storedUser = tokenStorage.getUser()
  const sessionToken =
    storedUser?.authProvider === 'digiphonepay' ? tokenStorage.getToken() || '' : ''

  const token = cleanEnvValue(
    import.meta.env.VITE_PORTAL_TOKEN ||
      import.meta.env.VITE_BBPS_TOKEN ||
      sessionToken ||
      '',
  )
    .replace(/^Bearer\s+/i, '')
    .trim()

  return { url, token }
}

function getPortalConfig() {
  const { url, token } = getPortalCredentials()

  if (!url) {
    throw new Error(
      'Portal endpoint is not configured. Set VITE_PORTAL_MASTER_ENDPOINT in your .env.local file.',
    )
  }

  if (!token) {
    throw new Error(
      'Portal token is missing. Set VITE_PORTAL_TOKEN (or VITE_BBPS_TOKEN) in your .env.local file.',
    )
  }

  return { url, token }
}

function isUpstreamFailure(payload, httpOk) {
  if (!httpOk) return true
  if (!payload || typeof payload !== 'object') return false
  if (payload.status === false || payload.success === false) return true

  const statusStr = String(payload.status || '').trim().toLowerCase()
  if (statusStr === 'error' || statusStr === 'failed' || statusStr === 'fail') {
    return true
  }

  const codeStr = String(payload.statuscode || payload.statusCode || '')
    .trim()
    .toUpperCase()
  if (
    codeStr === 'ERR' ||
    codeStr === 'FAL' ||
    codeStr === 'FAIL' ||
    /^[45]\d{2}$/.test(codeStr)
  ) {
    return true
  }

  return false
}

function deriveServiceCategory({ type = 'service', label = '', name = '', code = '' }) {
  const safeType = String(type || 'service').trim().toLowerCase()
  if (safeType === 'qr' || /qr_image/i.test(code)) return 'QR Config'
  const hay = `${label} ${name} ${code}`.toLowerCase()
  if (/payout|transfer|remit|movetobank|mtb|qrmtb|nixafin/.test(hay)) return 'Disbursement'
  if (/bbps|credit/.test(hay)) return 'Utility & Cards'
  if (
    /add-money|addmoney|rupay|qr-collection|qrcollection|pg|payu|zwitch|easebuzz|paytm|diamond|platinum|feeflex/.test(
      hay,
    )
  ) {
    return 'Collection & PG'
  }
  if (/commission/.test(hay)) return 'Commission'
  return 'Portal Setting'
}

function normalizePortalServiceRow(row) {
  const id = Number(row?.id)
  const name = String(row?.name || '').replace(/\r?\n/g, ' ').trim()
  const type = String(row?.type || 'service').trim() || 'service'
  const label = String(row?.label || '').trim()
  const code = String(row?.code || PORTAL_SERVICE_ID_TO_CODE[id] || '').trim()
  const rawValue = row?.value !== undefined && row?.value !== null ? String(row.value).trim() : '0'
  const enabled =
    type === 'qr'
      ? Boolean(rawValue && rawValue !== '0')
      : rawValue === '1' || rawValue.toLowerCase() === 'true'

  return {
    id,
    code,
    name,
    type,
    label,
    value: rawValue,
    category: deriveServiceCategory({ type, label, name, code }),
    enabled,
    createdAt: row?.created_at || null,
    updatedAt: row?.updated_at || null,
  }
}

function readJsonStorage(key, fallback) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

function writeJsonStorage(key, value) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage write errors in restricted contexts
  }
}

function removeStorageKey(key) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    window.localStorage.removeItem(key)
  } catch {
    // Ignore storage remove errors in restricted contexts
  }
}

function readLocalOverrides() {
  const parsed = readJsonStorage(OVERRIDES_STORAGE_KEY, {})
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
}

function emitPortalServicesUpdated() {
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent(PORTAL_SERVICES_UPDATED_EVENT))
    }
  } catch {
    // Ignore event dispatch failures
  }
}

async function callPortalMaster({ formFields = { type: 'list' } } = {}) {
  const { url, token } = getPortalConfig()

  const formData = new FormData()
  Object.entries(formFields || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, String(value))
    }
  })

  let response
  let rawText = ''
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      body: formData,
    })
    rawText = await response.text()
  } catch {
    throw new Error('Unable to reach portal service right now.')
  }

  let payload = {}
  try {
    payload = rawText ? JSON.parse(rawText) : {}
  } catch {
    throw new Error('Portal provider returned an invalid JSON response.')
  }

  const bodyCodeStr = String(payload?.statuscode || payload?.statusCode || '').trim()
  if (
    response.status === 401 ||
    response.status === 403 ||
    bodyCodeStr === '401' ||
    bodyCodeStr === '403'
  ) {
    throw new Error(
      'Portal authentication failed. Verify VITE_PORTAL_TOKEN or VITE_BBPS_TOKEN in .env.local.',
    )
  }

  if (isUpstreamFailure(payload, response.ok)) {
    throw new Error(
      payload?.message || payload?.error || 'Portal provider rejected the request.',
    )
  }

  return payload
}

/**
 * Frontend-only Portal Master API helper for Service Manager testing.
 * Reads endpoint configuration from .env.local and filters to allowed service IDs.
 */
export const portalMasterService = {
  hasPortalToken() {
    const { url, token } = getPortalCredentials()
    return Boolean(url && token)
  },

  hasCachedServices() {
    const cached = readJsonStorage(CACHE_STORAGE_KEY, null)
    return Array.isArray(cached) && cached.length > 0
  },

  getStatusMap() {
    const statusMap = {}
    const cached = readJsonStorage(CACHE_STORAGE_KEY, [])
    if (Array.isArray(cached)) {
      cached.forEach((item) => {
        const id = Number(item?.id)
        const code = String(item?.code || PORTAL_SERVICE_ID_TO_CODE[id] || '').trim()
        if (code) {
          statusMap[code] = {
            id,
            code,
            name: item?.name || '',
            enabled: Boolean(item?.enabled),
            value: String(item?.value ?? (item?.enabled ? '1' : '0')),
          }
        }
      })
    }

    const overrides = readLocalOverrides()
    Object.entries(overrides).forEach(([key, entry]) => {
      if (!entry || typeof entry !== 'object') return
      const id = Number(entry.id ?? key)
      const code = String(entry.code || PORTAL_SERVICE_ID_TO_CODE[id] || '').trim()
      if (!code) return
      const existing = statusMap[code] || {}
      const nextEnabled = Boolean(entry.enabled)
      statusMap[code] = {
        ...existing,
        id: Number.isFinite(id) ? id : existing.id,
        code,
        enabled: nextEnabled,
        value: String(entry.value ?? (nextEnabled ? '1' : '0')),
      }
    })

    return statusMap
  },

  async ensureServicesLoaded({ force = false } = {}) {
    if (import.meta.env.MODE === 'test') {
      return null
    }
    if (!this.hasPortalToken() || (!force && this.hasCachedServices())) {
      return null
    }
    if (!inflightListPromise) {
      inflightListPromise = this.listServices({ sync: force })
        .catch(() => null)
        .finally(() => {
          inflightListPromise = null
        })
    }
    return inflightListPromise
  },

  applyRemoteStatuses(items = []) {
    if (!Array.isArray(items) || items.length === 0) return []
    const overrides = readLocalOverrides()
    const normalized = items
      .filter((row) => ALLOWED_PORTAL_SERVICE_ID_SET.has(Number(row?.id)))
      .map((row) => {
        const id = Number(row.id)
        const base = {
          id,
          code: String(row.code || PORTAL_SERVICE_ID_TO_CODE[id] || '').trim(),
          name: String(row.name || '').replace(/\r?\n/g, ' ').trim(),
          type: String(row.type || 'service').trim() || 'service',
          label: String(row.label || '').trim(),
          value: String(row.value ?? (row.enabled ? '1' : '0')),
          category: row.category || deriveServiceCategory(row),
          enabled: Boolean(row.enabled),
          createdAt: row.createdAt || row.created_at || null,
          updatedAt: row.updatedAt || row.updated_at || null,
        }
        const pendingOverride = overrides[String(id)]
        if (pendingOverride?.pendingSync) {
          const nextEnabled = Boolean(pendingOverride.enabled)
          return {
            ...base,
            enabled: nextEnabled,
            value: base.type === 'qr' ? base.value : nextEnabled ? '1' : '0',
          }
        }
        if (pendingOverride && !pendingOverride.pendingSync) {
          delete overrides[String(id)]
        }
        return base
      })
      .sort((a, b) => a.id - b.id)

    writeJsonStorage(OVERRIDES_STORAGE_KEY, overrides)
    writeJsonStorage(CACHE_STORAGE_KEY, normalized)
    emitPortalServicesUpdated()
    return normalized
  },

  markOverrideSynced(id) {
    const numericId = Number(id)
    const overrides = readLocalOverrides()
    const entry = overrides[String(numericId)]
    if (entry && typeof entry === 'object') {
      overrides[String(numericId)] = { ...entry, pendingSync: false }
      writeJsonStorage(OVERRIDES_STORAGE_KEY, overrides)
    }
  },

  async listServices({ sync = false } = {}) {
    if (sync) {
      removeStorageKey(OVERRIDES_STORAGE_KEY)
    }

    const payload = await callPortalMaster({
      formFields: { type: 'list' },
    })

    if (String(payload?.statuscode || '').toUpperCase() !== 'TXN' || !Array.isArray(payload?.data)) {
      throw new Error(payload?.message || 'Unexpected portal service list response.')
    }

    const overrides = sync ? {} : readLocalOverrides()

    const list = payload.data
      .filter((row) => ALLOWED_PORTAL_SERVICE_ID_SET.has(Number(row?.id)))
      .map(normalizePortalServiceRow)
      .sort((a, b) => a.id - b.id)
      .map((item) => {
        const override = overrides[String(item.id)]
        if (!override || typeof override !== 'object') return item
        const nextEnabled = Boolean(override.enabled)
        return {
          ...item,
          enabled: nextEnabled,
          value: item.type === 'qr' ? item.value : nextEnabled ? '1' : '0',
        }
      })

    writeJsonStorage(CACHE_STORAGE_KEY, list)
    emitPortalServicesUpdated()
    return list
  },

  async toggleService(id, active) {
    const numericId = Number(id)
    if (!ALLOWED_PORTAL_SERVICE_ID_SET.has(numericId)) {
      throw new Error('Service not found.')
    }

    const enabled = Boolean(active)
    const value = enabled ? '1' : '0'
    const code = PORTAL_SERVICE_ID_TO_CODE[numericId] || ''

    const overrides = readLocalOverrides()
    overrides[String(numericId)] = { id: numericId, code, enabled, value, pendingSync: true }
    writeJsonStorage(OVERRIDES_STORAGE_KEY, overrides)

    const cached = readJsonStorage(CACHE_STORAGE_KEY, [])
    if (Array.isArray(cached) && cached.length > 0) {
      const updatedCache = cached.map((item) =>
        Number(item?.id) === numericId ? { ...item, enabled, value } : item,
      )
      writeJsonStorage(CACHE_STORAGE_KEY, updatedCache)
    }

    emitPortalServicesUpdated()

    return {
      id: numericId,
      code,
      enabled,
      value,
      success: true,
    }
  },
}
