import { apiClient, tokenStorage } from '../../core/http/apiClient'

/**
 * Production Transaction & Ledger Service
 * All transactions, reports, and account statements come strictly from backend APIs.
 */
export const transactionService = {
  async list({ page = 1, limit = 20, status = 'All', search = '' } = {}) {
    if (tokenStorage.getUser()?.authProvider === 'digiphonepay') {
      return { items: [], total: 0, page, limit }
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
