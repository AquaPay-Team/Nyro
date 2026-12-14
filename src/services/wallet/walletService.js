import { apiClient, isBackendConfigured, tokenStorage } from '../../core/http/apiClient'
import {
  defaultBalances,
  defaultStats,
  defaultCommissionData,
} from '../../data/dashboardData'
import {
  createRupayLoadRequest,
  formatInrCurrency,
  getApprovedMainWalletCredit,
  parseInrValue,
} from '../../features/wallet/rupayLoadStore'

function applyMainWalletCredit(cards = []) {
  const user = tokenStorage.getUser()
  const extraCredit = getApprovedMainWalletCredit(user)
  if (!extraCredit || !Array.isArray(cards)) return cards
  return cards.map((card) => {
    if (card?.id !== 'main') return card
    const baseAmount = parseInrValue(card.value)
    return {
      ...card,
      value: formatInrCurrency(baseAmount + extraCredit),
    }
  })
}

/**
 * Production Wallet & Financial Reports Service
 * Communicates with backend endpoints and falls back cleanly when wallet routes are offline/not yet deployed.
 */
export const walletService = {
  async getBalances() {
    if (isBackendConfigured()) {
      try {
        const res = await apiClient.get('/wallet/balances')
        const data = res?.data || res
        const cards = Array.isArray(data) ? data : data?.items || []
        return applyMainWalletCredit(cards)
      } catch (err) {
        if (err?.status !== 404 && import.meta.env.PROD) {
          throw err
        }
      }
    }
    return applyMainWalletCredit(defaultBalances)
  },

  async submitRupayLoad(payload) {
    const activeUser = payload?.user || tokenStorage.getUser()
    const createdRequest = createRupayLoadRequest({
      amount: payload?.amount,
      utr: payload?.utr,
      slipFileName: payload?.slipFileName,
      slipDataUrl: payload?.slipDataUrl,
      user: activeUser,
    })

    if (isBackendConfigured()) {
      try {
        const res = await apiClient.post('/wallet/rupay-load', {
          amount: payload?.amount,
          utr: payload?.utr,
          slipFileName: payload?.slipFileName,
        })
        return { ...(res?.data || res), localRequest: createdRequest }
      } catch (err) {
        if (err?.status === 404 || !err?.status) {
          return {
            success: true,
            status: 'Pending',
            request: createdRequest,
            message: 'Request submitted for manual Admin verification.',
          }
        }
        throw err
      }
    }

    return {
      success: true,
      status: 'Pending',
      request: createdRequest,
      message: 'Request submitted for manual Admin verification.',
    }
  },

  async getTransferReturns({ page = 1, limit = 10, search = '' } = {}) {
    if (!isBackendConfigured()) {
      return { items: [], total: 0, page, limit }
    }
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
  },

  async getMetrics() {
    if (isBackendConfigured()) {
      const res = await apiClient.get('/reports/metrics')
      const data = res?.data || res
      return Array.isArray(data) ? data : data?.items || []
    }
    return import.meta.env.DEV ? defaultStats : []
  },

  async getCommissions() {
    if (isBackendConfigured()) {
      const res = await apiClient.get('/reports/commissions')
      const data = res?.data || res
      return data || { metrics: [], slabs: [] }
    }
    return import.meta.env.DEV ? defaultCommissionData : { metrics: [], slabs: [] }
  },
}
