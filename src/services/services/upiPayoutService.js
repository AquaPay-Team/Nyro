import { tokenStorage } from '../../core/http/apiClient'

const UPI_VPA_REGEX = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/

function cleanEnvValue(value) {
  return String(value || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
}

function getUpiPayoutUrl() {
  const endpoint = cleanEnvValue(import.meta.env.VITE_UPI_PAYOUT_ENDPOINT)
  if (!endpoint) {
    throw new Error('VITE_UPI_PAYOUT_ENDPOINT is missing in .env.local')
  }
  if (/^https?:\/\//i.test(endpoint)) return endpoint

  const baseUrl = cleanEnvValue(
    import.meta.env.VITE_DIGIPHONE_BASE_URL ||
      import.meta.env.VITE_PORTAL_BASE_URL ||
      import.meta.env.VITE_BBPS_BASE_URL,
  ).replace(/\/+$/, '')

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
    throw new Error('Authentication token is missing for UPI Payout.')
  }
  return token
}

function buildTxnId(userId) {
  const safeId = String(userId || '').replace(/\D/g, '') || '0'
  return `NYR${safeId}${Date.now()}`
}

export function isValidUpiVpa(vpa) {
  return UPI_VPA_REGEX.test(String(vpa || '').trim())
}

/**
 * Axis UPI Payout Service (v2).
 * Visible UI fields: Amount, UPI ID, Beneficiary Name.
 * Auto-populates purpose, email_id, mobile, and txnid from the signed-in user.
 */
export const upiPayoutService = {
  async initiateUpiPayout({
    amount,
    upiVpa,
    beneficiaryName,
    purpose = 'UPI Payout',
    emailId,
    mobile,
    userId,
  }) {
    const cleanAmount = String(amount ?? '').trim()
    const numericAmount = Number(cleanAmount)
    const cleanVpa = String(upiVpa || '').trim()
    const cleanName = String(beneficiaryName || '').trim()

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      throw new Error('Enter a valid amount.')
    }
    if (!isValidUpiVpa(cleanVpa)) {
      throw new Error('Enter a valid UPI ID (e.g. name@bank).')
    }
    if (!cleanName) {
      throw new Error('Enter beneficiary name.')
    }

    const storedUser = tokenStorage.getUser() || {}
    const resolvedEmail = String(emailId || storedUser.email || '').trim()
    const resolvedMobile = String(mobile || storedUser.mobile || storedUser.phone || '').trim()
    const resolvedUserId = userId ?? storedUser.id ?? ''
    const txnid = buildTxnId(resolvedUserId)

    const url = getUpiPayoutUrl()
    const token = getProviderToken()

    const body = {
      amount: cleanAmount,
      upi_vpa: cleanVpa,
      beneficiary_name: cleanName,
      purpose: String(purpose || 'UPI Payout').trim(),
      email_id: resolvedEmail,
      mobile: resolvedMobile,
      txnid,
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
      throw new Error('Unable to reach UPI Payout service right now.')
    }

    let payload = {}
    try {
      payload = rawText ? JSON.parse(rawText) : {}
    } catch {
      throw new Error('UPI Payout service returned an invalid response.')
    }

    const codeStr = String(payload?.statuscode || payload?.statusCode || '')
      .trim()
      .toUpperCase()
    const innerCodeStr = String(payload?.data?.statuscode || payload?.data?.statusCode || '')
      .trim()
      .toUpperCase()

    const isFailed =
      !response.ok ||
      payload?.status === false ||
      payload?.success === false ||
      ['ERR', 'FAL', 'FAIL', 'TXF'].includes(codeStr) ||
      ['ERR', 'FAL', 'FAIL', 'TXF'].includes(innerCodeStr)

    if (isFailed) {
      throw new Error(
        payload?.message ||
          payload?.error ||
          payload?.data?.message ||
          'UPI Payout request failed.',
      )
    }

    const data =
      payload?.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
        ? payload.data
        : payload

    const resolvedStatus =
      data?.status ||
      payload?.status ||
      (codeStr === 'TXP' || codeStr === 'PEN' ? 'Pending' : 'Success')

    return {
      status: String(resolvedStatus),
      statuscode: codeStr || 'TXN',
      txnid: data?.txnid || data?.txn_id || txnid,
      utr: data?.utr || data?.rrn || data?.refid || '',
      amount: numericAmount,
      upiVpa: cleanVpa,
      beneficiaryName: cleanName,
      message: payload?.message || data?.message || 'UPI Payout initiated successfully.',
    }
  },
}
