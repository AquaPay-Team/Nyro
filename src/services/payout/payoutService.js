import { apiClient, isBackendConfigured } from '../../core/http/apiClient'

export const DEFAULT_BENEFICIARIES = [
  {
    id: 1,
    name: 'Rahul Sharma',
    bank: 'HDFC Bank',
    accountNumber: 'XXXX XXXX 1234',
    ifsc: 'HDFC0001234',
    transferType: 'IMPS',
    verified: false,
  },
  {
    id: 2,
    name: 'Rahul Sharma',
    bank: 'ICICI Bank',
    accountNumber: 'XXXX XXXX 5678',
    ifsc: 'ICIC0005678',
    transferType: 'IMPS',
    verified: true,
  },
  {
    id: 3,
    name: 'Rahul Sharma',
    bank: 'State Bank of India',
    accountNumber: 'XXXX XXXX 9012',
    ifsc: 'SBIN0009012',
    transferType: 'NEFT',
    verified: false,
  },
]

const cloneDefaults = () => DEFAULT_BENEFICIARIES.map((item) => ({ ...item }))

let sessionCustomerStore = {}
let sessionBeneficiaryStore = {}

/**
 * Payout Service: manages customer KYC lookup, beneficiary management, and payouts
 * via /payout/* API endpoints with offline demo fallback.
 */
export const payoutService = {
  async lookupCustomer(mobile) {
    if (isBackendConfigured()) {
      try {
        const res = await apiClient.get('/payout/customer', { params: { mobile } })
        return res?.data || res
      } catch (err) {
        if (!import.meta.env.DEV) throw err
      }
    }
    return {
      mobile,
      customer: sessionCustomerStore[mobile] || null,
      beneficiaries: sessionBeneficiaryStore[mobile] || cloneDefaults(),
    }
  },

  async verifyCustomerKyc(details) {
    if (isBackendConfigured()) {
      try {
        const res = await apiClient.post('/payout/customer/verify', details)
        return res?.data || res
      } catch (err) {
        if (!import.meta.env.DEV) throw err
      }
    }
    sessionCustomerStore = {
      ...sessionCustomerStore,
      [details.mobile]: details,
    }
    if (!sessionBeneficiaryStore[details.mobile]) {
      sessionBeneficiaryStore = {
        ...sessionBeneficiaryStore,
        [details.mobile]: cloneDefaults(),
      }
    }
    return {
      customer: details,
      beneficiaries: sessionBeneficiaryStore[details.mobile],
    }
  },

  async listBeneficiaries(mobile) {
    if (!mobile) return []
    if (isBackendConfigured()) {
      try {
        const res = await apiClient.get('/payout/beneficiaries', { params: { mobile } })
        const data = res?.data || res
        return Array.isArray(data) ? data : data?.items || []
      } catch (err) {
        if (!import.meta.env.DEV) throw err
      }
    }
    return sessionBeneficiaryStore[mobile] || cloneDefaults()
  },

  async addBeneficiary({ mobile, account }) {
    if (isBackendConfigured()) {
      try {
        const res = await apiClient.post('/payout/beneficiaries', { mobile, ...account })
        return res?.data || res
      } catch (err) {
        if (!import.meta.env.DEV) throw err
      }
    }
    const current = sessionBeneficiaryStore[mobile] || cloneDefaults()
    const nextId = current.length > 0 ? Math.max(...current.map((b) => b.id)) + 1 : 1
    const created = {
      id: nextId,
      ...account,
      verified: false,
    }
    sessionBeneficiaryStore = {
      ...sessionBeneficiaryStore,
      [mobile]: [...current, created],
    }
    return created
  },

  async verifyBeneficiary({ mobile, bankId }) {
    if (isBackendConfigured()) {
      try {
        const res = await apiClient.post(`/payout/beneficiaries/${bankId}/verify`, { mobile })
        return res?.data || res
      } catch (err) {
        if (!import.meta.env.DEV) throw err
      }
    }
    const current = sessionBeneficiaryStore[mobile] || cloneDefaults()
    sessionBeneficiaryStore = {
      ...sessionBeneficiaryStore,
      [mobile]: current.map((b) => (b.id === bankId ? { ...b, verified: true } : b)),
    }
    return { id: bankId, verified: true }
  },
}
