import axios from 'axios'
import { ENV } from '../../config/env'
import { resolveTenantSlug } from '../../tenants/tenantResolver'

const TOKEN_KEY = 'nyro_access_token'
const USER_KEY = 'nyro_auth_user'

/**
 * Token & Session Storage utility
 */
export const tokenStorage = {
  getToken() {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  setToken(token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token)
      else localStorage.removeItem(TOKEN_KEY)
    } catch {
      // ignore
    }
  },
  getUser() {
    try {
      const raw = localStorage.getItem(USER_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  },
  setUser(user) {
    try {
      if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
      else localStorage.removeItem(USER_KEY)
    } catch {
      // ignore
    }
  },
  clear() {
    this.setToken(null)
    this.setUser(null)
  },
}

let onUnauthorizedCallback = null

export function setUnauthorizedCallback(cb) {
  onUnauthorizedCallback = cb
}

/**
 * Production Axios instance:
 * - Injects `X-Tenant-ID` from resolved tenant slug
 * - Injects `Authorization: Bearer <token>`
 * - Unwraps response.data while preserving error status/response metadata
 * - Handles 401 session expiry cleanly
 */
export const apiClient = axios.create({
  baseURL: ENV.API_URL || '',
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

export const httpClient = apiClient

apiClient.interceptors.request.use(
  (config) => {
    if (import.meta.env.VITE_SEND_TENANT_HEADER === 'true') {
      const tenantSlug = resolveTenantSlug()
      if (tenantSlug) {
        config.headers['X-Tenant-ID'] = tenantSlug
      }
    }

    const token = tokenStorage.getToken()
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  (error) => Promise.reject(error)
)

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status

    if (status === 401) {
      tokenStorage.clear()
      onUnauthorizedCallback?.()
    }

    const rawMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      ''
    const serverCode =
      error.response?.data?.code ||
      error.response?.data?.errorCode ||
      ''

    let friendlyMessage = 'Unable to complete your request. Please try again.'
    if (status === 404) {
      friendlyMessage = 'The requested resource was not found.'
    } else if (status === 403) {
      friendlyMessage = 'You do not have permission to perform this action.'
    } else if (status === 401) {
      friendlyMessage = 'Your session has expired. Please sign in again.'
    } else if (rawMessage && !/\b(sql|exception|stack|jwt)\b/i.test(rawMessage)) {
      friendlyMessage = rawMessage
    } else if (status >= 500) {
      friendlyMessage = 'Service is temporarily busy. Please try again shortly.'
    }

    const wrappedError = new Error(friendlyMessage)
    wrappedError.status = status
    wrappedError.code = error.code
    wrappedError.serverCode = serverCode
    wrappedError.response = error.response
    return Promise.reject(wrappedError)
  }
)

export const isBackendConfigured = () => Boolean(ENV.API_URL)
