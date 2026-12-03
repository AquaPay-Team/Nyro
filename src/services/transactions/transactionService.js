import { apiClient, isBackendConfigured } from '../../core/http/apiClient'
import { defaultTransactions } from '../../data/dashboardData'

/**
 * Production Transaction Service
 * Direct backend ledger retrieval and transaction execution with offline dev fallback only.
 */
export const transactionService = {
  async list({ page = 1, limit = 20, status = 'All', search = '' } = {}) {
    if (isBackendConfigured()) {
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
    }

    if (import.meta.env.DEV) {
      return {
        items: defaultTransactions,
        total: defaultTransactions.length,
        page,
        limit,
      }
    }

    return { items: [], total: 0, page, limit }
  },

  async create({ amount, product, type = 'credit', metadata = {} }) {
    try {
      const res = await apiClient.post('/transactions', { amount, product, type, metadata })
      return res?.data || res
    } catch (err) {
      if (import.meta.env.DEV) {
        const simulatedTx = {
          id: `tx-${Date.now()}`,
          name: 'Manual Posting',
          refNote: 'Admin Terminal',
          timestamp: new Date().toLocaleDateString('en-IN') + ' ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
          txnId: `NYR${Date.now()}`,
          utr: `UTR${Math.floor(100000000000 + Math.random() * 900000000000)}`,
          product: product || 'RuPay UPI Load',
          amount: `+₹${parseFloat(amount).toFixed(2)}`,
          closingBal: '₹7,581.50',
          type,
          status: 'Success',
        }
        return simulatedTx
      }
      throw err
    }
  },

  async listReports({ reportType = 'all', page = 1, limit = 50 } = {}) {
    try {
      const res = await apiClient.get('/reports/transactions', {
        params: { reportType, page, limit },
      })
      const data = res?.data || res
      const items = Array.isArray(data) ? data : data?.items || data?.data || []
      return { items, total: data?.total || items.length }
    } catch {
      return null
    }
  },

  async listStatements({ ledgerType = 'main', page = 1, limit = 20 } = {}) {
    try {
      const res = await apiClient.get('/reports/statements', {
        params: { ledgerType, page, limit },
      })
      const data = res?.data || res
      const items = Array.isArray(data) ? data : data?.items || data?.data || []
      return { items, total: data?.total || items.length }
    } catch {
      return null
    }
  },
}
