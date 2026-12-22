import { apiClient, tokenStorage } from '../../core/http/apiClient'

function cleanEnvValue(value) {
  return String(value || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
}

function getStatementUrl() {
  const endpoint = cleanEnvValue(import.meta.env.VITE_STATEMENT_ALL_ENDPOINT)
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

function normalizeStatus(rawStatus) {
  const s = String(rawStatus || '').trim().toLowerCase()
  if (s === 'success' || s === 'txn' || s === 'completed') return 'Success'
  if (s === 'pending' || s === 'txp' || s === 'initiated' || s === 'processing') return 'Pending'
  if (s === 'refunded' || s === 'refund' || s === 'reversed') return 'Refunded'
  return 'Failed'
}

function splitCreatedAt(createdAt) {
  const raw = String(createdAt || '').trim()
  if (!raw) return { date: '—', time: '', timestamp: '—' }
  const parts = raw.split(/\s+/)
  return {
    date: parts[0] || raw,
    time: parts[1] || '',
    timestamp: raw,
  }
}

function mapReportTypeToProduct(reportType) {
  const t = String(reportType || '').trim().toLowerCase()
  if (t === 'payout') return 'dmt'
  if (t === 'bbps') return 'bbps'
  if (t === 'cc') return 'creditcard'
  if (t === 'rupay') return 'rupayqr'
  return undefined
}

function mapReportTypeToCategory(product) {
  const p = String(product || '').trim().toLowerCase()
  if (p === 'dmt' || p.includes('payout') || p.includes('smartdmt') || p.includes('nixafin')) return 'payout'
  if (p.includes('bbps')) return 'bbps'
  if (p.includes('credit')) return 'cc'
  if (p.includes('rupay') || p.includes('qr')) return 'rupay'
  if (
    p.includes('payu') ||
    p.includes('zwitch') ||
    p.includes('easebuzz') ||
    p.includes('pg') ||
    p.includes('add')
  ) {
    return 'add'
  }
  if (p.includes('comm')) return 'comm'
  return 'all'
}

/**
 * Normalizes a statement/all row into the shape expected by ReportTableRow,
 * TransactionsTable, TransactionDetailModal, and InvoiceModal.
 * Intentionally excludes sensitive nested user fields (e.g. password_old, tpin).
 */
export function normalizeStatementRow(row = {}) {
  const { date, time, timestamp } = splitCreatedAt(row.created_at)
  const product = String(row.product || row.provider?.type || 'transaction').trim()
  const status = normalizeStatus(row.status)
  const amountNum = Number(row.amount ?? 0)
  const amountStr = Number.isFinite(amountNum) ? amountNum.toFixed(2) : String(row.amount || '0.00')
  const chargeNum = Number(row.charge ?? 0)
  const openingNum = Number(row.opening_balance ?? 0)
  const closingNum = Number(row.closing_balance ?? 0)
  const safeUserName = row.user?.name || row.optional2 || row.optional1 || 'Merchant'
  const safePhone = row.mobile || row.user?.mobile || '—'
  const safeRole = row.user?.role?.name || 'Retailer'

  const hasBankDetails = Boolean(row.optional3 || row.optional4 || row.optional5)
  const txnDetails = hasBankDetails
    ? {
        type: 'bank',
        name: row.optional2 || safeUserName,
        bank: row.optional3 || '—',
        acNo: row.optional4 || '—',
        ifsc: row.optional5 || '—',
      }
    : {
        type: 'dmt',
        name: row.optional1 || safeUserName,
        desc: row.description || row.provider?.name || product.toUpperCase(),
      }

  const txnId = row.txnid || row.apitxnid || String(row.id || '')

  return {
    id: row.id ?? txnId,
    idNumber: String(row.id ?? ''),
    txnId,
    refId: row.apitxnid || txnId,
    utr: row.utr || '',
    date,
    time,
    timestamp,
    name: row.optional2 || row.optional1 || safeUserName,
    userName: safeUserName,
    phone: safePhone,
    role: safeRole,
    walletType: row.wallet_type ? `${row.wallet_type} wallet` : 'main wallet',
    transType: row.trans_type || 'debit',
    product: row.provider?.name || product.toUpperCase(),
    rawProduct: product,
    reportCategory: mapReportTypeToCategory(product),
    apiName: row.api_name || '',
    operatorName: row.provider?.name || '',
    amount: amountStr,
    charge: Number.isFinite(chargeNum) ? chargeNum.toFixed(2) : '0.00',
    opening: Number.isFinite(openingNum) ? openingNum.toFixed(2) : '0.00',
    closing: Number.isFinite(closingNum) ? closingNum.toFixed(2) : '0.00',
    closingBal: Number.isFinite(closingNum)
      ? `₹${closingNum.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : '₹0.00',
    credited: Number.isFinite(closingNum) ? closingNum.toFixed(2) : '0.00',
    status,
    refNote: row.description || row.remark || '',
    description: row.description || '',
    txnDetails,
  }
}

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
    settlement_type: settlementType || 'all',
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

/**
 * Production Transaction & Ledger Service
 * Uses provider statement/all endpoint in DigiPhonePay mode, and backend APIs otherwise.
 */
export const transactionService = {
  async list({ page = 1, limit = 20, status = 'All', search = '' } = {}) {
    if (tokenStorage.getUser()?.authProvider === 'digiphonepay') {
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
    if (tokenStorage.getUser()?.authProvider === 'digiphonepay' && getStatementUrl()) {
      const mappedProduct = product || mapReportTypeToProduct(reportType)
      return fetchStatementAll({
        page,
        limit,
        status,
        product: mappedProduct,
        search: search || reference,
        fromDate,
        toDate,
        settlementType: 'all',
      })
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
  } = {}) {
    if (tokenStorage.getUser()?.authProvider === 'digiphonepay' && getStatementUrl()) {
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
