import { tokenStorage } from '../../core/http/apiClient'
import { cleanEnvValue, getProviderBaseUrl } from '../../core/http/providerClient'

export { cleanEnvValue }

export function resolveConfiguredUrl(endpointEnv) {
  const endpoint = cleanEnvValue(endpointEnv)
  if (!endpoint) return ''
  if (/^https?:\/\//i.test(endpoint)) return endpoint

  const baseUrl = getProviderBaseUrl()
  if (!baseUrl) return ''
  return `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`
}

export function getStatementUrl() {
  return resolveConfiguredUrl(import.meta.env.VITE_STATEMENT_ALL_ENDPOINT)
}

export function getStatementMainUrl() {
  return resolveConfiguredUrl(import.meta.env.VITE_STATEMENT_MAIN_ENDPOINT)
}

export function getBbpsReportUrl() {
  return resolveConfiguredUrl(import.meta.env.VITE_BBPS_REPORT_ENDPOINT)
}

export function getPayoutReportUrl() {
  return resolveConfiguredUrl(import.meta.env.VITE_PAYOUT_REPORT_ENDPOINT)
}

export function getAddMoneyReportUrl() {
  return resolveConfiguredUrl(import.meta.env.VITE_ADD_MONEY_REPORT_ENDPOINT)
}

export function getCommissionReportUrl() {
  return resolveConfiguredUrl(import.meta.env.VITE_COMMISSION_REPORT_ENDPOINT)
}

export function getRupayReportUrl() {
  return resolveConfiguredUrl(import.meta.env.VITE_RUPAY_REPORT_ENDPOINT)
}

export function getUpiPayoutReportUrl() {
  return resolveConfiguredUrl(import.meta.env.VITE_UPI_PAYOUT_REPORT_ENDPOINT)
}

export function getProviderToken() {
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
