import { tokenStorage } from '../../core/http/apiClient'
import { normalizeStatementRow } from '../transactions/transactionService'

const ADD_MONEY_GATEWAYS = Object.freeze([
  {
    id: 4,
    code: 'payueducation',
    name: 'NYRO 1',
    endpointEnv: () => import.meta.env.VITE_PG_PAYU_EDUCATION_ENDPOINT,
    payloadStyle: 'beneficiary',
    redirectField: 'redirectUrl',
    redirectIncludesTxn: false,
    includeFurl: true,
  },
  {
    id: 5,
    code: 'zwitch',
    name: 'NYRO 2',
    endpointEnv: () => import.meta.env.VITE_PG_ZWITCH_ENDPOINT,
    payloadStyle: 'beneficiary',
    redirectField: 'redirect_url',
    redirectIncludesTxn: false,
    includeFurl: false,
  },
  {
    id: 6,
    code: 'easebuzz',
    name: 'NYRO 3',
    endpointEnv: () => import.meta.env.VITE_PG_EASEBUZZ_ENDPOINT,
    payloadStyle: 'beneficiary',
    redirectField: 'redirect_url',
    redirectIncludesTxn: false,
    includeFurl: false,
  },
  {
    id: 12,
    code: 'payucruise',
    name: 'NYRO 4',
    endpointEnv: () => import.meta.env.VITE_PG_PAYU_CRUISE_ENDPOINT,
    payloadStyle: 'beneficiary',
    redirectField: 'redirectUrl',
    redirectIncludesTxn: true,
    includeFurl: false,
  },
  {
    id: 24,
    code: 'premiumpg4',
    name: 'Premium 3',
    endpointEnv: () => import.meta.env.VITE_PG_PREMIUM_4_ENDPOINT,
    payloadStyle: 'customer',
    redirectField: 'redirect_url',
    redirectIncludesTxn: false,
    includeFurl: false,
  },
  {
    id: 27,
    code: 'premiumpg7',
    name: 'Premium 5',
    endpointEnv: () => import.meta.env.VITE_PG_PREMIUM_7_ENDPOINT,
    payloadStyle: 'customer',
    redirectField: 'redirect_url',
    redirectIncludesTxn: false,
    includeFurl: false,
  },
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

function extractRedirectInfo(payload) {
  const node = payload?.data && typeof payload.data === 'object' ? payload.data : payload

  const redirectUrl =
    node?.payment_link ||
    node?.paymentLink ||
    payload?.payment_link ||
    payload?.paymentLink ||
    node?.redirectUrl ||
    node?.redirect_url ||
    node?.payment_url ||
    node?.paymentUrl ||
    node?.pay_url ||
    node?.url ||
    node?.link ||
    payload?.redirectUrl ||
    payload?.redirect_url ||
    payload?.payment_url ||
    payload?.paymentUrl ||
    payload?.pay_url ||
    payload?.url ||
    payload?.link ||
    ''

  const actionUrl = node?.actionUrl || node?.action_url || ''
  const formData = node?.formData || node?.form_data || node?.params || null

  const txnId =
    node?.txnId ||
    node?.txnid ||
    node?.txn_id ||
    node?.order_id ||
    node?.orderId ||
    ''

  return { redirectUrl, actionUrl, formData, txnId, raw: payload }
}

let inflightPlansPromise = null
let cachedPlans = null
let cachedAt = 0
const PLANS_CACHE_TTL_MS = 60 * 1000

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
              categories,
              mode: 'live',
            }
          } catch {
            return {
              id: gw.code,
              portalId: gw.id,
              code: gw.code,
              name: gw.name,
              categories: [],
              mode: 'live',
            }
          }
        }),
      )

      const plans = settled.filter(Boolean)
      const result = { plans, categories: [] }
      cachedPlans = result
      cachedAt = Date.now()
      return result
    })().finally(() => {
      inflightPlansPromise = null
    })

    return inflightPlansPromise
  },

  async initiatePayment({ planCode, portalId, amount, settlementType }) {
    const codeKey = String(planCode || '').trim().toLowerCase()
    const gateway = ADD_MONEY_GATEWAYS.find(
      (gw) => gw.code === codeKey || gw.id === Number(portalId),
    )

    if (!gateway) {
      throw new Error(`Payment gateway not found for plan: ${planCode || portalId}`)
    }

    const endpointUrl = resolveEndpointUrl(gateway.endpointEnv())
    const token = getProviderToken()

    if (!endpointUrl) {
      throw new Error(`Endpoint URL missing in .env for ${gateway.name}.`)
    }
    if (!token) {
      throw new Error('Authentication token is required to initiate payment.')
    }

    const numericAmount = Number(amount)
    if (!Number.isFinite(numericAmount) || numericAmount < 100) {
      throw new Error('Minimum amount is ₹100.')
    }

    const storedUser = tokenStorage.getUser() || {}
    const rawProfileId = String(storedUser?.id ?? '').trim()
    const safeProfileId = rawProfileId && !/^\d{10}$/.test(rawProfileId) ? rawProfileId : ''
    const txnid = safeProfileId ? `NYR${safeProfileId}${Date.now()}` : `NYR${Date.now()}`

    const beneficiaryName = String(storedUser?.name || storedUser?.userName || '').trim()
    const mobileNumber = String(storedUser?.mobile || storedUser?.phone || '')
      .replace(/\D/g, '')
      .slice(-10)
    const emailId = String(storedUser?.email || '').trim()

    if (!beneficiaryName || !mobileNumber || !emailId) {
      throw new Error('Profile name, mobile number, and email are required to initiate payment.')
    }

    const baseReturnUrl =
      cleanEnvValue(import.meta.env.VITE_PAYIN_REDIRECT_URL) ||
      `${window.location.origin}/user/services/add-money`
    const redirectUrl = gateway.redirectIncludesTxn
      ? `${baseReturnUrl}?txnid=${encodeURIComponent(txnid)}`
      : baseReturnUrl

    const fields =
      gateway.payloadStyle === 'customer'
        ? {
            amount: Number(amount),
            txnid,
            customer_name: beneficiaryName,
            customer_phone: mobileNumber,
            customer_email: emailId,
            redirect_url: redirectUrl,
            redirectUrl,
            settlement_type: settlementType === 'INSTANT' ? 'instant' : settlementType,
          }
        : {
            amount: Number(amount),
            txnid,
            beneficiaryName,
            mobileNumber,
            emailId,
            [gateway.redirectField || 'redirectUrl']: redirectUrl,
            settlement_type: settlementType === 'INSTANT' ? 'instant' : settlementType,
          }
    if (gateway.includeFurl) {
      fields.furl = redirectUrl
    }

    const payload = await postForm(endpointUrl, token, fields)

    const info = extractRedirectInfo(payload)
    return {
      ...info,
      txnId: info.txnId || txnid,
    }
  },

  async verifyPaymentStatus(txnId) {
    const statusEndpoint = resolveEndpointUrl(import.meta.env.VITE_ADD_MONEY_STATUS_ENDPOINT)
    const token = getProviderToken()

    if (!statusEndpoint) {
      throw new Error('Add Money status endpoint is missing in .env.')
    }
    if (!token) {
      throw new Error('Authentication token is required to verify payment.')
    }

    const payload = await postForm(statusEndpoint, token, {
      txnid: txnId,
    })
    const rawRow = payload?.data && typeof payload.data === 'object' ? payload.data : null
    if (!rawRow) return null
    const normalized = normalizeStatementRow(rawRow)
    return {
      ...normalized,
      shopName: rawRow?.user?.shopname || rawRow?.user?.shopName || '—',
    }
  },
}