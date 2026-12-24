import { tokenStorage } from '../../core/http/apiClient'

const ADD_MONEY_GATEWAYS = Object.freeze([
  { id: 4, code: 'payueducation', name: 'Silver 1', subtitle: 'Payu Education' },
  { id: 5, code: 'zwitch', name: 'Silver 2', subtitle: 'Zwitch' },
  { id: 6, code: 'easebuzz', name: 'Silver 3', subtitle: 'Paytm' },
  { id: 12, code: 'payucruise', name: 'Silver 4', subtitle: 'Payu Cruise' },
  { id: 24, code: 'premiumpg4', name: 'Premium 3', subtitle: 'Premium PG 4' },
  { id: 27, code: 'premiumpg7', name: 'Premium 5', subtitle: 'Premium PG 15' },
])

function cleanEnvValue(value) {
  return String(value || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
}

function resolveEndpointUrl(envKeyValue) {
  const endpoint = cleanEnvValue(envKeyValue)
  if (!endpoint) return ''
  if (/^https?:\/\//i.test(endpoint)) return endpoint
  const baseUrl = cleanEnvValue(
    import.meta.env.VITE_DIGIPHONE_BASE_URL ||
      import.meta.env.VITE_PORTAL_BASE_URL ||
      import.meta.env.VITE_BBPS_BASE_URL,
  ).replace(/\/+$/, '')
  if (!baseUrl) return ''
  return `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`
}

function getProviderToken() {
  const storedUser = tokenStorage.getUser()
  const sessionToken =
    storedUser?.authProvider === 'digiphonepay' ? tokenStorage.getToken() || '' : ''
  return cleanEnvValue(
    sessionToken ||
      import.meta.env.VITE_PORTAL_TOKEN ||
      import.meta.env.VITE_BBPS_TOKEN ||
      tokenStorage.getToken() ||
      '',
  )
    .replace(/^Bearer\s+/i, '')
    .trim()
}

function formatCharge(value, chargeType) {
  const num = Number(value)
  if (!Number.isFinite(num)) return '0.00%'
  return String(chargeType || '').toLowerCase() === 'flat'
    ? `₹${num.toFixed(2)}`
    : `${num.toFixed(2)}%`
}

async function postForm(url, token, fields) {
  const formData = new FormData()
  Object.entries(fields || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null) formData.append(k, String(v))
  })
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    body: formData,
  })
  const rawText = await response.text()
  const payload = rawText ? JSON.parse(rawText) : {}
  const code = String(payload?.statuscode || payload?.statusCode || '')
    .trim()
    .toUpperCase()
  if (!response.ok || (code && code !== 'TXN' && code !== '200')) {
    throw new Error(payload?.message || payload?.error || 'Request failed.')
  }
  return payload
}

let inflightPlansPromise = null
let cachedPlans = null
let cachedAt = 0
const PLANS_CACHE_TTL_MS = 60 * 1000

/**
 * Fetches active Add Money / PG gateways from master/portal
 * and hydrates each gateway's live % charges from master/scheme.
 */
export const addMoneyService = {
  isConfigured() {
    const portalUrl = resolveEndpointUrl(import.meta.env.VITE_PORTAL_MASTER_ENDPOINT)
    const schemeUrl = resolveEndpointUrl(import.meta.env.VITE_SCHEME_MASTER_ENDPOINT)
    return Boolean(portalUrl && schemeUrl && getProviderToken())
  },

  clearCache() {
    cachedPlans = null
    cachedAt = 0
  },

  async getLivePlans({ force = false } = {}) {
    if (
      !force &&
      import.meta.env.MODE !== 'test' &&
      cachedPlans &&
      Date.now() - cachedAt < PLANS_CACHE_TTL_MS
    ) {
      return cachedPlans
    }

    if (inflightPlansPromise) {
      return inflightPlansPromise
    }

    const portalUrl = resolveEndpointUrl(import.meta.env.VITE_PORTAL_MASTER_ENDPOINT)
    const schemeUrl = resolveEndpointUrl(import.meta.env.VITE_SCHEME_MASTER_ENDPOINT)
    const token = getProviderToken()

    if (!portalUrl || !schemeUrl) {
      throw new Error('Add Money portal or scheme endpoint is missing in .env.local.')
    }
    if (!token) {
      throw new Error('Authentication token is required to load Add Money plans.')
    }

    inflightPlansPromise = (async () => {
      const portalPayload = await postForm(portalUrl, token, { type: 'list' })
      const portalRows = Array.isArray(portalPayload?.data) ? portalPayload.data : []
      const enabledByCode = new Map()
      portalRows.forEach((row) => {
        const code = String(row?.code || '').trim().toLowerCase()
        const enabled = String(row?.value ?? '0').trim() === '1'
        if (code) enabledByCode.set(code, enabled)
      })

      const activeGateways = ADD_MONEY_GATEWAYS.filter(
        (gw) => enabledByCode.get(gw.code) === true,
      )

      const settled = await Promise.all(
        activeGateways.map(async (gw) => {
          try {
            const schemePayload = await postForm(schemeUrl, token, {
              type: 'getusercommission',
              provider_type: gw.code,
            })
            const rows = Array.isArray(schemePayload?.data) ? schemePayload.data : []
            const categories = rows
              .filter((item) => item?.provider?.name)
              .map((item) => ({
                label: String(item.provider.name).trim(),
                charge: formatCharge(item.servicecharge, item.chargetype),
                tPlusOne: formatCharge(item.servicecharge, item.chargetype),
                instantExtra: formatCharge(item.instantcharge, item.instantchargetype),
              }))
            return {
              id: gw.code,
              portalId: gw.id,
              code: gw.code,
              name: gw.name,
              subtitle: gw.subtitle,
              categories,
              mode: 'live',
            }
          } catch {
            return null
          }
        }),
      )

      const plans = settled.filter((plan) => plan && plan.categories.length > 0)
      const result = { plans, categories: [] }
      cachedPlans = result
      cachedAt = Date.now()
      return result
    })().finally(() => {
      inflightPlansPromise = null
    })

    return inflightPlansPromise
  },
}
