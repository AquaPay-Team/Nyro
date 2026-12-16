import { ROLES } from '../../constants/roles'
import { KYC_STATUSES } from '../../constants/kycStatus'
import { tokenStorage } from '../../core/http/apiClient'

const DEFAULT_DIGIPHONE_BASE_URL = 'https://digiphonepay.com/public/api'

function getDigiPhoneBaseUrl() {
  return String(
    import.meta.env.VITE_DIGIPHONE_BASE_URL ||
      import.meta.env.VITE_PORTAL_BASE_URL ||
      import.meta.env.VITE_BBPS_BASE_URL ||
      DEFAULT_DIGIPHONE_BASE_URL,
  )
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .replace(/\/+$/, '')
}

function buildRetailerUser({ mobile, payload }) {
  const cleanMobile = String(mobile || '').trim()
  const rawUser = payload?.user || payload?.data?.user || payload?.data || {}
  const suffix = cleanMobile.slice(-4)
  return {
    id: String(rawUser?.id || cleanMobile || '1'),
    name: String(rawUser?.name || (suffix ? `Retailer ${suffix}` : 'Retailer')).trim(),
    mobile: cleanMobile,
    phone: cleanMobile,
    email: rawUser?.email || (cleanMobile ? `${cleanMobile}@nyro.in` : 'retailer@nyro.in'),
    role: ROLES.RT,
    role_slug: ROLES.RT,
    role_id: 8,
    kyc_status: KYC_STATUSES.APPROVED,
    kyc: { status: KYC_STATUSES.APPROVED },
    authProvider: 'digiphonepay',
  }
}

async function postDigiPhoneLoginForm(fields) {
  const baseUrl = getDigiPhoneBaseUrl()
  const formData = new FormData()
  Object.entries(fields || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, String(value))
    }
  })

  let response
  let rawText = ''
  try {
    response = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: formData,
    })
    rawText = await response.text()
  } catch {
    throw new Error('Unable to reach DigiPhonePay login service right now.')
  }

  let payload = {}
  try {
    payload = rawText ? JSON.parse(rawText) : {}
  } catch {
    throw new Error('Login service returned an invalid response.')
  }

  if (!response.ok) {
    throw new Error(payload?.message || payload?.error || 'Login request failed.')
  }

  return payload
}

/**
 * Frontend-only DigiPhonePay /auth/login helper (no backend API / no /me call).
 * Logs authenticated users in with the RT (Retailer) role.
 */
export const digiPhoneAuthService = {
  async sendLoginOtp({ mobile, password }) {
    const cleanMobile = String(mobile || '').trim()
    const cleanPassword = String(password || '')
    if (!cleanMobile || !cleanPassword) {
      throw new Error('Enter mobile number and password.')
    }

    const payload = await postDigiPhoneLoginForm({
      mobile: cleanMobile,
      password: cleanPassword,
      via: 'otp',
    })

    const statusCode = Number(payload?.statuscode ?? payload?.statusCode)
    if (statusCode === 1300) {
      return {
        requiresOtp: true,
        otpAlreadySent: true,
        token: null,
        message: payload?.message || 'OTP sent successfully.',
        user: buildRetailerUser({ mobile: cleanMobile, payload }),
      }
    }

    if (statusCode === 200 && payload?.token) {
      const user = buildRetailerUser({ mobile: cleanMobile, payload })
      tokenStorage.setToken(payload.token)
      tokenStorage.setUser(user)
      return {
        requiresOtp: false,
        otpAlreadySent: false,
        token: payload.token,
        accessToken: payload.token,
        message: payload?.message || 'You are logged in successfully.',
        user,
      }
    }

    throw new Error(payload?.message || payload?.error || 'Invalid login credentials.')
  },

  async verifyLoginOtp({ mobile, password, otp }) {
    const cleanMobile = String(mobile || '').trim()
    const cleanPassword = String(password || '')
    const cleanOtp = String(otp || '').trim()
    if (!cleanMobile || !cleanPassword || !cleanOtp) {
      throw new Error('Mobile number, password, and OTP are required.')
    }

    const payload = await postDigiPhoneLoginForm({
      mobile: cleanMobile,
      password: cleanPassword,
      via: 'otp',
      value: cleanOtp,
    })

    const statusCode = Number(payload?.statuscode ?? payload?.statusCode)
    if (statusCode !== 200 || !payload?.token) {
      throw new Error(payload?.message || payload?.error || 'Invalid OTP. Please try again.')
    }

    const user = buildRetailerUser({ mobile: cleanMobile, payload })
    tokenStorage.setToken(payload.token)
    tokenStorage.setUser(user)

    return {
      token: payload.token,
      accessToken: payload.token,
      message: payload?.message || 'You are logged in successfully.',
      user,
    }
  },
}
