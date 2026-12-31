import { tokenStorage } from './apiClient'

/**
 * Shared helpers for direct provider API services (DigiPhonePay / BBPS / etc.).
 * Keeps env cleaning, URL resolution, Bearer token lookup, and error parsing in one place.
 */
export function cleanEnvValue(value) {
  return String(value || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
}

export function getProviderBaseUrl() {
  return cleanEnvValue(
    import.meta.env.VITE_DIGIPHONE_BASE_URL ||
      import.meta.env.VITE_PORTAL_BASE_URL ||
      import.meta.env.VITE_BBPS_BASE_URL,
  ).replace(/\/+$/, '')
}

export function resolveProviderUrl(endpointValue, missingEndpointMsg) {
  const endpoint = cleanEnvValue(endpointValue)
  if (!endpoint) {
    throw new Error(missingEndpointMsg)
  }
  if (/^https?:\/\//i.test(endpoint)) return endpoint

  const baseUrl = getProviderBaseUrl()
  if (!baseUrl) {
    throw new Error('Provider base URL is missing in .env.local')
  }
  return `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`
}

export function getProviderToken(missingTokenMsg = 'Authentication token is missing. Please log in again.') {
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
    throw new Error(missingTokenMsg)
  }
  return token
}

export function extractProviderError(payload, fallback) {
  return (
    payload?.message ||
    payload?.error ||
    payload?.details?.message ||
    fallback
  )
}

export function isProviderErrorStatus(payload) {
  const code = String(payload?.statuscode || '').toUpperCase()
  const status = String(payload?.status || '').toLowerCase()
  if (['ERR', 'FAL', 'FAIL', 'ERROR'].includes(code)) return true
  if (['error', 'failed', 'failure'].includes(status)) return true
  return false
}

export async function parseJsonSafe(response) {
  try {
    return await response.json()
  } catch {
    return null
  }
}
