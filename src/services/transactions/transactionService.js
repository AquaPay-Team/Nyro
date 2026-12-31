import { apiClient, tokenStorage } from '../../core/http/apiClient'
import {
  cleanEnvValue,
  getAddMoneyReportUrl,
  getBbpsReportUrl,
  getCommissionReportUrl,
  getPayoutReportUrl,
  getProviderToken,
  getRupayReportUrl,
  getStatementMainUrl,
  getStatementUrl,
  getUpiPayoutReportUrl,
} from './reportConfig'
import {
  mapReportTypeToProduct,
  normalizeStatementRow,
} from './statementNormalizer'

export { normalizeStatementRow }

async function fetchStatementAll({
  page = 1,
  limit = 50,
  fromDate,
  toDate,
  product,
  status,
  search,
  settlementType = 'all',
} = {}) {
  const url = getStatementUrl()
  const token = getProviderToken()
  if (!url || !token) {
    return { items: [], total: 0, pagination: null }
  }

  const body = {
    page,
    per_page: limit,
  }
  if (settlementType && settlementType !== 'all') {
    body.settlement_type = settlementType
  }
  if (fromDate) body.from_date = fromDate
  if (toDate) body.to_date = toDate
  if (product) body.product = product
  if (status && status !== 'All' && status !== 'All Statuses') {
    body.status = String(status).toLowerCase()
  }
  if (search) body.search = search

  let response
  let rawText = ''
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    rawText = await response.text()
  } catch {
    throw new Error('Unable to load transaction statements right now.')
  }

  let payload = {}
  try {
    payload = rawText ? JSON.parse(rawText) : {}
  } catch {
    throw new Error('Statement service returned an invalid response.')
  }

  const codeStr = String(payload?.statuscode || payload?.statusCode || '').trim().toUpperCase()
  if (!response.ok || (codeStr && codeStr !== 'TXN' && codeStr !== '200')) {
    throw new Error(payload?.message || payload?.error || 'Unable to load statements.')
  }

  const rawItems = Array.isArray(payload?.data) ? payload.data : []
  const items = rawItems.map(normalizeStatementRow)
  const total = payload?.pagination?.total ?? items.length

  return {
    items,
    total,
    pagination: payload?.pagination || null,
  }
}

async function fetchStatementMain({
  page = 1,
  limit = 10,
  fromDate,
  toDate,
  settlementType = 'instant',
  userId,
} = {}) {
  const url = getStatementMainUrl()
  const token = getProviderToken()
  if (!url || !token) {
    return { items: [], total: 0, pagination: null }
  }

  const storedUser = tokenStorage.getUser()
  const rawUserId = String(userId || storedUser?.id || '').trim()
  const isMobilePlaceholder = /^\d{10}$/.test(rawUserId)
  const resolvedUserId = rawUserId && !isMobilePlaceholder ? rawUserId : ''

  const formData = new FormData()
  if (resolvedUserId) formData.append('user_id', resolvedUserId)
  formData.append('settlement_type', settlementType || 'instant')
  formData.append('page', String(page))
  formData.append('per_page', String(limit))
  if (fromDate) formData.append('date_from', fromDate)
  if (toDate) formData.append('date_to', toDate)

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
    throw new Error('Unable to load main statement right now.')
  }

  let payload = {}
  try {
    payload = rawText ? JSON.parse(rawText) : {}
  } catch {
    throw new Error('Main statement service returned an invalid response.')
  }

  const codeStr = String(payload?.statuscode || payload?.statusCode || '').trim().toUpperCase()
  if (!response.ok || (codeStr && codeStr !== 'TXN' && codeStr !== '200')) {
    throw new Error(payload?.message || payload?.error || 'Unable to load main statement.')
  }

  const paginator = payload?.data && !Array.isArray(payload.data) ? payload.data : null
  const rawItems = Array.isArray(paginator?.data)
    ? paginator.data
    : Array.isArray(payload?.data)
      ? payload.data
      : []
  const items = rawItems.map(normalizeStatementRow)
  const total = Number(paginator?.total ?? payload?.pagination?.total ?? items.length)

  return {
    items,
    total: Number.isFinite(total) ? total : items.length,
    pagination: paginator
      ? {
          current_page: paginator.current_page ?? page,
          last_page: paginator.last_page ?? 1,
          per_page: paginator.per_page ?? limit,
          total: Number.isFinite(total) ? total : items.length,
        }
      : payload?.pagination || null,
  }
}

async function fetchServiceReport({
  url,
  label = 'report',
  includeType = true,
  page = 1,
  limit = 50,
  status,
  search,
  fromDate,
  toDate,
} = {}) {
  const token = getProviderToken()
  if (!url || !token) {
    return { items: [], total: 0, pagination: null }
  }

  const formData = new FormData()
  if (includeType) formData.append('type', 'report')
  formData.append('page', String(page))
  formData.append('per_page', String(limit))
  if (fromDate) formData.append('from_date', fromDate)
  if (toDate) formData.append('to_date', toDate)
  if (status && status !== 'All') formData.append('status', String(status).toLowerCase())
  if (search) formData.append('search', String(search))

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
    throw new Error(`Unable to load ${label} right now.`)
  }

  let payload = {}
  try {
    payload = rawText ? JSON.parse(rawText) : {}
  } catch {
    throw new Error(`${label} service returned an invalid response.`)
  }

  const codeStr = String(payload?.statuscode || payload?.statusCode || '').trim().toUpperCase()
  if (!response.ok || (codeStr && codeStr !== 'TXN' && codeStr !== '200')) {
    throw new Error(payload?.message || payload?.error || `Unable to load ${label}.`)
  }

  const rawItems = Array.isArray(payload?.data)
    ? payload.data
    : Array.isArray(payload?.data?.data)
      ? payload.data.data
      : []
  const items = rawItems.map(normalizeStatementRow)
  const total = Number(payload?.pagination?.total ?? payload?.data?.total ?? items.length)

  return {
    items,
    total: Number.isFinite(total) ? total : items.length,
    pagination: payload?.pagination || null,
    filters: payload?.filters || null,
  }
}

async function fetchCommissionReport({ fromDate, toDate } = {}) {
  const url = getCommissionReportUrl()
  const token = getProviderToken()
  if (!url || !token) {
    return { items: [], total: 0, totalAmount: 0, pagination: null }
  }

  const body = {}
  if (fromDate) body.from_date = fromDate
  if (toDate) body.to_date = toDate

  let response
  let rawText = ''
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    rawText = await response.text()
  } catch {
    throw new Error('Unable to load commission report right now.')
  }

  let payload = {}
  try {
    payload = rawText ? JSON.parse(rawText) : {}
  } catch {
    throw new Error('Commission report service returned an invalid response.')
  }

  const codeStr = String(payload?.statuscode || payload?.statusCode || '').trim().toUpperCase()
  if (!response.ok || (codeStr && codeStr !== 'TXN' && codeStr !== '200')) {
    throw new Error(payload?.message || payload?.error || 'Unable to load commission report.')
  }

  const rawItems = Array.isArray(payload?.data) ? payload.data : []
  const items = rawItems.map(normalizeStatementRow)
  const totalAmount = Number(payload?.total_amount ?? 0)

  return {
    items,
    total: items.length,
    totalAmount: Number.isFinite(totalAmount) ? totalAmount : 0,
    pagination: null,
  }
}

async function fetchRupayReport({ page = 1, limit = 100, fromDate, toDate } = {}) {
  const url = getRupayReportUrl()
  const token = getProviderToken()
  if (!url || !token) {
    return { items: [], total: 0, pagination: null }
  }

  const formatYmd = (dateObj) => {
    const y = dateObj.getFullYear()
    const m = String(dateObj.getMonth() + 1).padStart(2, '0')
    const d = String(dateObj.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  const today = new Date()
  const sevenDaysAgo = new Date(today)
  sevenDaysAgo.setDate(today.getDate() - 7)

  const body = {
    limit,
    page,
    from_date: fromDate || formatYmd(sevenDaysAgo),
    to_date: toDate || formatYmd(today),
  }

  let response
  let rawText = ''
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    rawText = await response.text()
  } catch {
    throw new Error('Unable to load RuPay UPI report right now.')
  }

  let payload = {}
  try {
    payload = rawText ? JSON.parse(rawText) : {}
  } catch {
    throw new Error('RuPay UPI report service returned an invalid response.')
  }

  const codeStr = String(payload?.statuscode || payload?.statusCode || '').trim().toUpperCase()
  if (!response.ok || (codeStr && codeStr !== 'TXN' && codeStr !== '200')) {
    throw new Error(payload?.message || payload?.error || 'Unable to load RuPay UPI report.')
  }

  const looksLikeSlipPath = (val) => {
    const s = String(val || '').trim()
    if (!s) return false
    return /^(https?:\/\/|data:|blob:)/i.test(s) || /\.(png|jpe?g|webp|gif|pdf)(\?.*)?$/i.test(s) || s.includes('rupayqr-receipts/')
  }

  const resolveAssetUrl = (rawVal) => {
    const val = String(rawVal || '').trim().replace(/^\/+/, '')
    if (!val) return ''
    if (/^(https?:\/\/|data:|blob:)/i.test(rawVal)) return String(rawVal).trim()
    const base = cleanEnvValue(
      import.meta.env.VITE_DIGIPHONE_BASE_URL ||
        import.meta.env.VITE_PORTAL_BASE_URL ||
        import.meta.env.VITE_BBPS_BASE_URL,
    )
      .replace(/\/+$/, '')
      .replace(/\/api$/i, '')
    if (!base) return val
    if (val.startsWith('rupayqr-receipts/')) {
      const origin = base.replace(/\/public$/i, '')
      return `${origin}/storage/app/public/${val}`
    }
    if (val.startsWith('storage/') || val.startsWith('uploads/')) {
      return `${base}/${val}`
    }
    return `${base}/${val}`
  }

  const rawItems = Array.isArray(payload?.data) ? payload.data : []
  const items = rawItems.map((row) => {
    const normalized = normalizeStatementRow(row)
    const rawSlip =
      row?.screenshot ??
      row?.receipt_url ??
      row?.receipt ??
      row?.slip_url ??
      row?.slip ??
      row?.payment_slip ??
      row?.image ??
      (looksLikeSlipPath(row?.name) ? row.name : '')
    const slipUrl = resolveAssetUrl(rawSlip)
    const qrVendor =
      row?.qrvendor ?? row?.qr_vendor ?? row?.vendor ?? row?.provider?.name ?? row?.api_name ?? ''
    const displayName = row?.user_name || normalized.userName
    return {
      ...normalized,
      userId: row?.user_id ?? '',
      userName: displayName,
      reportCategory: 'rupay',
      rawProduct: normalized.rawProduct || 'rupayupi',
      slipUrl,
      slipType: slipUrl ? 'image' : 'none',
      slipLabel: slipUrl ? 'Slip' : '',
      txnDetails:
        normalized.txnDetails && typeof normalized.txnDetails === 'object'
          ? {
              ...normalized.txnDetails,
              type: 'rupay',
              name: displayName,
              mobile: row?.customer_mobile || row?.mobile || normalized.phone,
              qrVendor,
            }
          : {
              type: 'rupay',
              name: displayName,
              mobile: row?.customer_mobile || row?.mobile || normalized.phone,
              desc: normalized.description || 'RuPay UPI Load',
              qrVendor,
            },
    }
  })
  const total = Number(payload?.total ?? items.length)

  return {
    items,
    total: Number.isFinite(total) ? total : items.length,
    pagination: {
      current_page: Number(payload?.current_page ?? page),
      last_page: Number(payload?.total_pages ?? 1),
      per_page: limit,
      total: Number.isFinite(total) ? total : items.length,
    },
  }
}

async function fetchUpiPayoutReport() {
  const url = getUpiPayoutReportUrl()
  const token = getProviderToken()
  if (!url || !token) {
    return { items: [], total: 0, pagination: null }
  }

  const formData = new FormData()
  formData.append('type', 'report')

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
    throw new Error('Unable to load UPI Payout report right now.')
  }

  let payload = {}
  try {
    payload = rawText ? JSON.parse(rawText) : {}
  } catch {
    throw new Error('UPI Payout report service returned an invalid response.')
  }

  const codeStr = String(payload?.statuscode || payload?.statusCode || '').trim().toUpperCase()
  if (!response.ok || (codeStr && codeStr !== 'TXN' && codeStr !== '200')) {
    throw new Error(payload?.message || payload?.error || 'Unable to load UPI Payout report.')
  }

  const rawItems = Array.isArray(payload?.data) ? payload.data : []
  const items = rawItems.map(normalizeStatementRow)

  return {
    items,
    total: items.length,
    pagination: payload?.pagination || null,
  }
}

/**
 * Production Transaction & Ledger Service
 * Uses provider statement/all endpoint in DigiPhonePay mode, and backend APIs otherwise.
 */
export const transactionService = {
  async list({ page = 1, limit = 20, status = 'All', search = '', fromDate, toDate, settlementType, userId } = {}) {
    if (tokenStorage.getUser()?.authProvider === 'digiphonepay') {
      if (getStatementMainUrl()) {
        const res = await fetchStatementMain({
          page,
          limit,
          fromDate,
          toDate,
          settlementType: settlementType || 'instant',
          userId,
        })
        return {
          items: res.items,
          total: res.total,
          page,
          limit,
        }
      }
      if (!getStatementUrl()) {
        return { items: [], total: 0, page, limit }
      }
      const res = await fetchStatementAll({ page, limit, status, search })
      return {
        items: res.items,
        total: res.total,
        page,
        limit,
      }
    }
    try {
      const res = await apiClient.get('/transactions', {
        params: {
          page,
          limit,
          status: status === 'All' ? undefined : status,
          search: search || undefined,
        },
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

  async create({ amount, product, type = 'credit', metadata = {} }) {
    if (tokenStorage.getUser()?.authProvider === 'digiphonepay') {
      return {
        id: metadata?.txnid || null,
        amount,
        product,
        type,
        metadata,
        skippedBackend: true,
      }
    }
    const res = await apiClient.post('/transactions', { amount, product, type, metadata })
    return res?.data || res
  },

  async listReports({
    reportType = 'all',
    page = 1,
    limit = 50,
    status,
    product,
    reference,
    search,
    fromDate,
    toDate,
  } = {}) {
    if (tokenStorage.getUser()?.authProvider === 'digiphonepay') {
      const normalizedReportType = String(reportType || '').trim().toLowerCase()
      if (normalizedReportType === 'bbps' && getBbpsReportUrl()) {
        return fetchServiceReport({
          url: getBbpsReportUrl(),
          label: 'BBPS report',
          page,
          limit,
          status,
          search: search || reference,
          fromDate,
          toDate,
        })
      }
      if (normalizedReportType === 'payout' && getPayoutReportUrl()) {
        return fetchServiceReport({
          url: getPayoutReportUrl(),
          label: 'Payout report',
          page,
          limit,
          status,
          search: search || reference,
          fromDate,
          toDate,
        })
      }
      if ((normalizedReportType === 'add' || normalizedReportType === 'addmoney') && getAddMoneyReportUrl()) {
        return fetchServiceReport({
          url: getAddMoneyReportUrl(),
          label: 'Add Money report',
          includeType: false,
          page,
          limit,
          status,
          search: search || reference,
          fromDate,
          toDate,
        })
      }
      if ((normalizedReportType === 'comm' || normalizedReportType === 'commission') && getCommissionReportUrl()) {
        return fetchCommissionReport({
          fromDate,
          toDate,
        })
      }
      if ((normalizedReportType === 'rupay' || normalizedReportType === 'rupayupi') && getRupayReportUrl()) {
        return fetchRupayReport({
          page,
          limit,
          fromDate,
          toDate,
        })
      }
      if ((normalizedReportType === 'upipayout' || normalizedReportType === 'upi-payout') && getUpiPayoutReportUrl()) {
        return fetchUpiPayoutReport()
      }
      if (getStatementUrl()) {
        const mappedProduct = product || mapReportTypeToProduct(reportType)
        return fetchStatementAll({
          page,
          limit,
          status,
          product: mappedProduct,
          search: search || reference,
          fromDate,
          toDate,
        })
      }
    }
    try {
      const res = await apiClient.get('/reports/transactions', {
        params: {
          reportType,
          page,
          limit,
          status: status || undefined,
          product: product || undefined,
          reference: reference || undefined,
          search: search || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        },
      })
      const data = res?.data || res
      const items = Array.isArray(data) ? data : data?.items || data?.data || []
      return { items, total: data?.total ?? items.length }
    } catch (err) {
      if (err?.status === 404) return { items: [], total: 0 }
      throw err
    }
  },

  async listStatements({
    ledgerType = 'main',
    page = 1,
    limit = 20,
    reference,
    status,
    search,
    fromDate,
    toDate,
    settlementType,
    userId,
  } = {}) {
    if (tokenStorage.getUser()?.authProvider === 'digiphonepay') {
      if (ledgerType === 'main' && getStatementMainUrl()) {
        return fetchStatementMain({
          page,
          limit,
          fromDate,
          toDate,
          settlementType: settlementType || 'instant',
          userId,
        })
      }
      if (getStatementUrl()) {
        return fetchStatementAll({
          page,
          limit,
          status,
          search: search || reference,
          fromDate,
          toDate,
          settlementType: ledgerType === 'main' ? 'all' : ledgerType,
        })
      }
    }
    try {
      const res = await apiClient.get('/reports/statements', {
        params: {
          ledgerType,
          page,
          limit,
          reference: reference || undefined,
          status: status || undefined,
          search: search || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        },
      })
      const data = res?.data || res
      const items = Array.isArray(data) ? data : data?.items || data?.data || []
      return { items, total: data?.total ?? items.length }
    } catch (err) {
      if (err?.status === 404) return { items: [], total: 0 }
      throw err
    }
  },
}
