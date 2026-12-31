import { apiClient, tokenStorage } from '../../core/http/apiClient'
import { isDigiPhoneAuthEnabled } from '../auth/authService'
import { digiPhoneDashboardService } from '../dashboard/digiPhoneDashboardService'

function shouldUseDigiPhoneDashboard() {
  if (tokenStorage.getUser()?.authProvider === 'digiphonepay') return true
  return isDigiPhoneAuthEnabled() && digiPhoneDashboardService.hasCredentials()
}

function cleanEnvValue(value) {
  return String(value || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
}

function getProviderBaseUrl() {
  return cleanEnvValue(
    import.meta.env.VITE_DIGIPHONE_BASE_URL ||
      import.meta.env.VITE_PORTAL_BASE_URL ||
      import.meta.env.VITE_BBPS_BASE_URL,
  ).replace(/\/+$/, '')
}

function resolveProviderUrl(endpointValue, missingEndpointMsg) {
  const endpoint = cleanEnvValue(endpointValue)
  if (!endpoint) {
    throw new Error(missingEndpointMsg)
  }
  if (/^https?:\/\//i.test(endpoint)) return endpoint

  const baseUrl = getProviderBaseUrl()
  if (!baseUrl) {
    throw new Error('Provider base URL is missing in .env.local')
  }
  return `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`
}

function getProviderToken() {
  const storedUser = tokenStorage.getUser()
  const sessionToken =
    storedUser?.authProvider === 'digiphonepay' ? tokenStorage.getToken() || '' : ''

  const token = cleanEnvValue(
    sessionToken ||
      import.meta.env.VITE_PORTAL_TOKEN ||
      import.meta.env.VITE_BBPS_TOKEN ||
      tokenStorage.getToken() ||
      '',
  )
    .replace(/^Bearer\s+/i, '')
    .trim()

  if (!token) {
    throw new Error('Authentication token is missing. Please log in again.')
  }
  return token
}

function buildRupayTxnId(userId) {
  const safeId = String(userId ?? '').replace(/\D/g, '') || '0'
  return `NYR${safeId}${Date.now()}`
}

function resolveQrImageUrl(rawQr) {
  const qr = cleanEnvValue(rawQr)
  if (!qr) return ''
  if (/^(https?:\/\/|data:|blob:)/i.test(qr)) return qr

  const baseUrl = getProviderBaseUrl().replace(/\/api$/i, '')
  if (!baseUrl) return qr
  return `${baseUrl}/${qr.replace(/^\/+/, '')}`
}

function extractErrorMessage(payload, fallback) {
  return (
    payload?.message ||
    payload?.error ||
    payload?.details?.message ||
    fallback
  )
}

function isErrorStatus(payload) {
  const code = String(payload?.statuscode || '').toUpperCase()
  const status = String(payload?.status || '').toLowerCase()
  if (['ERR', 'FAL', 'FAIL', 'ERROR'].includes(code)) return true
  if (['error', 'failed', 'failure'].includes(status)) return true
  return false
}

async function parseJsonSafe(response) {
  try {
    return await response.json()
  } catch {
    return null
  }
}

/**
 * Production Wallet & Financial Reports Service
 * All balances, QR config, settlement plans, and reports come from backend or DigiPhonePay APIs.
 */
export const walletService = {
  async getBalances() {
    if (shouldUseDigiPhoneDashboard()) {
      return digiPhoneDashboardService.getBalances()
    }
    try {
      const res = await apiClient.get('/wallet/balances')
      const data = res?.data || res
      return Array.isArray(data) ? data : data?.items || []
    } catch (err) {
      if (err?.status === 404) return []
      throw err
    }
  },

  async getRupayQr() {
    const qrEndpoint = cleanEnvValue(import.meta.env.VITE_RUPAY_QR_ENDPOINT)
    if (qrEndpoint) {
      const url = resolveProviderUrl(
        qrEndpoint,
        'VITE_RUPAY_QR_ENDPOINT is missing in .env.local',
      )
      const token = getProviderToken()
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      })
      const payload = await parseJsonSafe(response)
      if (!response.ok || isErrorStatus(payload)) {
        throw new Error(extractErrorMessage(payload, 'Unable to fetch RuPay UPI QR code.'))
      }
      const rawQr =
        payload?.qr_image ??
        payload?.data?.qr_image ??
        payload?.qr_url ??
        payload?.data?.qr_url ??
        payload?.qr ??
        payload?.data?.qr ??
        payload?.image ??
        payload?.data?.image ??
        ''
      return {
        ...(payload && typeof payload === 'object' ? payload : {}),
        qr_image: resolveQrImageUrl(rawQr),
      }
    }

    try {
      const res = await apiClient.get('/wallet/rupay-qr')
      return res?.data || res
    } catch (err) {
      if (err?.status === 404) return null
      throw err
    }
  },

  async submitRupayLoad({ amount, utr, slipFile, slipFileName, txnid, userId }) {
    const loadEndpoint = cleanEnvValue(import.meta.env.VITE_RUPAY_LOAD_ENDPOINT)
    if (loadEndpoint) {
      const url = resolveProviderUrl(
        loadEndpoint,
        'VITE_RUPAY_LOAD_ENDPOINT is missing in .env.local',
      )
      const token = getProviderToken()
      const storedUser = tokenStorage.getUser() || {}
      const resolvedUserId = userId ?? storedUser.id ?? storedUser.user_id ?? storedUser.profileId
      if (!(slipFile instanceof File) && !(slipFile instanceof Blob)) {
        throw new Error('Please attach the payment slip screenshot.')
      }
      const formData = new FormData()
      formData.append('txnid', txnid || buildRupayTxnId(resolvedUserId))
      formData.append('amount', String(amount))
      formData.append('utr', String(utr || '').trim())
      formData.append('settlement_type', 'instant')
      formData.append(
        'receipt',
        slipFile,
        slipFileName || slipFile.name || 'payment-slip.png',
      )

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        body: formData,
      })
      const payload = await parseJsonSafe(response)
      if (!response.ok || isErrorStatus(payload)) {
        throw new Error(
          extractErrorMessage(payload, 'Failed to submit RuPay UPI load request.'),
        )
      }
      return payload?.data || payload
    }

    if (slipFile instanceof File || slipFile instanceof Blob) {
      const formData = new FormData()
      formData.append('amount', String(amount))
      formData.append('utr', String(utr || '').trim())
      formData.append('slip', slipFile, slipFileName || slipFile.name || 'payment-slip.png')
      const res = await apiClient.post('/wallet/rupay-load', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      return res?.data || res
    }

    const res = await apiClient.post('/wallet/rupay-load', {
      amount: String(amount),
      utr: String(utr || '').trim(),
      slipFileName: slipFileName || '',
    })
    return res?.data || res
  },

  async getSettlementPlans() {
    try {
      const res = await apiClient.get('/wallet/settlement-plans')
      const data = res?.data || res
      return {
        categories: Array.isArray(data?.categories) ? data.categories : [],
        plans: Array.isArray(data?.plans) ? data.plans : Array.isArray(data) ? data : [],
      }
    } catch (err) {
      if (err?.status === 404) return { categories: [], plans: [] }
      throw err
    }
  },

  async initiateAddMoney(payload) {
    const res = await apiClient.post('/wallet/add-money', payload)
    return res?.data || res
  },

  async getTransferReturns({ page = 1, limit = 10, search = '' } = {}) {
    try {
      const res = await apiClient.get('/reports/transfer-returns', {
        params: { page, limit, search: search || undefined },
      })
      const data = res?.data || res
      const items = Array.isArray(data) ? data : data?.items || data?.data || []
      return {
        items,
        total: data?.total ?? items.length,
        page,
        limit,
      }
    } catch (err) {
      if (err?.status === 404) return { items: [], total: 0, page, limit }
      throw err
    }
  },

  async getMetrics() {
    if (shouldUseDigiPhoneDashboard()) {
      return digiPhoneDashboardService.getMetrics()
    }
    try {
      const res = await apiClient.get('/reports/metrics')
      const data = res?.data || res
      return Array.isArray(data) ? data : data?.items || data || []
    } catch (err) {
      if (err?.status === 404) return []
      throw err
    }
  },

  async getCommissions() {
    try {
      const res = await apiClient.get('/reports/commissions')
      const data = res?.data || res
      return data || { metrics: [], slabs: [] }
    } catch (err) {
      if (err?.status === 404) return { metrics: [], slabs: [] }
      throw err
    }
  },
}
