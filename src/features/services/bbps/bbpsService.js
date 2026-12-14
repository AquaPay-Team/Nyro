import { apiClient, isBackendConfigured } from '../../../core/http/apiClient'
/**
 * BBPS Production API Service
 * Connects strictly to backend BBPS endpoints via the central apiClient.
 * Never returns fabricated customer or bill amounts.
 */
export const bbpsService = {
  async listCreditCardBillers() {
    if (!isBackendConfigured()) {
      return null
    }
    const res = await apiClient.get('/bbps/billers', {
      params: { category: 'CREDIT_CARD' },
    })
    const payload = res?.data || res
    return Array.isArray(payload) ? payload : payload?.items || payload?.billers || null
  },

  async fetchCreditCardBill({ billerId, billerName, mobile, last4 }) {
    if (!isBackendConfigured()) {
      const err = new Error(
        'BBPS backend API is not configured (VITE_API_URL missing). Real bill fetch requires an active backend connection.',
      )
      err.code = 'BACKEND_NOT_CONFIGURED'
      throw err
    }

    try {
      const res = await apiClient.post('/bbps/fetch-bill', {
        category: 'CREDIT_CARD',
        billerId: billerId || undefined,
        billerName,
        mobile,
        last4,
      })

      const payload = res?.data || res
      const totalAmount = Number(payload?.totalAmount ?? payload?.amount)

      if (!payload || !Number.isFinite(totalAmount)) {
        throw new Error('Invalid bill response received from BBPS provider.')
      }

      return {
        billerId: payload.billerId || billerId || null,
        cardName: payload.billerName || billerName,
        customerName: payload.customerName || payload.accountHolderName || '—',
        mobile: payload.mobile || mobile,
        last4: payload.last4 || last4,
        billDate: payload.billDate || '—',
        dueDate: payload.dueDate || '—',
        totalAmount,
        minAmountDue:
          payload.minAmountDue != null && Number.isFinite(Number(payload.minAmountDue))
            ? Number(payload.minAmountDue)
            : null,
        billRefId: payload.billRefId || payload.referenceId || null,
      }
    } catch (err) {
      if (err?.status === 404) {
        const missingEndpointErr = new Error(
          'BBPS bill-fetch endpoint (/bbps/fetch-bill) is not available on the backend server yet.',
        )
        missingEndpointErr.status = 404
        throw missingEndpointErr
      }
      throw err
    }
  },

  async payCreditCardBill({ billerId, billerName, mobile, last4, pan, amount, billRefId }) {
    if (!isBackendConfigured()) {
      const err = new Error(
        'BBPS backend API is not configured. Payment cannot be processed without an active backend.',
      )
      err.code = 'BACKEND_NOT_CONFIGURED'
      throw err
    }

    try {
      const res = await apiClient.post('/bbps/pay', {
        category: 'CREDIT_CARD',
        billerId: billerId || undefined,
        billerName,
        mobile,
        last4,
        pan,
        amount: Number(amount),
        billRefId: billRefId || undefined,
      })

      const payload = res?.data || res
      return {
        status: String(payload?.status || 'SUCCESS').toUpperCase(),
        transactionId: payload?.transactionId || payload?.txnId || payload?.referenceId || null,
        bbpsRefId: payload?.bbpsRefId || payload?.operatorRef || null,
        message: payload?.message || 'Credit card bill payment submitted.',
      }
    } catch (err) {
      if (err?.status === 404) {
        const missingEndpointErr = new Error(
          'BBPS payment endpoint (/bbps/pay) is not available on the backend server yet.',
        )
        missingEndpointErr.status = 404
        throw missingEndpointErr
      }
      throw err
    }
  },
}