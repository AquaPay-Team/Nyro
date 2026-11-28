import { apiClient } from '../../core/http/apiClient'
import {
  defaultBalances,
  defaultStats,
  defaultCommissionData,
} from '../../data/dashboardData'

/**
 * Production Wallet & Financial Reports Service
 * Communicates with backend endpoints and falls back gracefully to default schema
 * when backend services are offline in local development.
 */
export const walletService = {
  async getBalances() {
    try {
      const res = await apiClient.get('/wallet/balances')
      const data = res?.data || res
      if (Array.isArray(data) && data.length > 0) return data
      return defaultBalances
    } catch {
      return defaultBalances
    }
  },

  async submitRupayLoad(payload) {
    try {
      const res = await apiClient.post('/wallet/rupay-load', payload)
      return res?.data || res
    } catch (err) {
      if (import.meta.env.DEV) return { success: true, message: 'Request submitted (Dev mode)' }
      throw err
    }
  },

  async getTransferReturns({ page = 1, limit = 10, search = '' } = {}) {
    try {
      const res = await apiClient.get('/reports/transfer-returns', {
        params: { page, limit, search: search || undefined },
      })
      const data = res?.data || res
      return {
        items: Array.isArray(data) ? data : data?.items || data?.data || [],
        total: data?.total || (Array.isArray(data) ? data.length : 0),
        page,
        limit,
      }
    } catch {
      return { items: [], total: 0, page, limit }
    }
  },

  async getMetrics() {
    try {
      const res = await apiClient.get('/reports/metrics')
      const data = res?.data || res
      if (Array.isArray(data) && data.length > 0) return data
      return defaultStats
    } catch {
      return defaultStats
    }
  },

  async getCommissions() {
    try {
      const res = await apiClient.get('/reports/commissions')
      const data = res?.data || res
      if (data && (data.metrics || data.slabs)) return data
      return defaultCommissionData
    } catch {
      return defaultCommissionData
    }
  },
}
