import axios from 'axios'
import { ENV } from '../../config/env'
import { resolveTenantSlug } from '../../tenants/tenantResolver'
import { sanitizeErrorMessage } from '../../utils/errorHandler'

const TOKEN_KEY = 'nyro_access_token'
const USER_KEY = 'nyro_auth_user'
const PERSIST_KEY = 'nyro_session_persist'

function getActiveStorage() {
  try {
    if (window.sessionStorage?.getItem(PERSIST_KEY) === 'session') {
      return window.sessionStorage
    }
    return window.localStorage
  } catch {
    return null
  }
}

/**
 * Token & Session Storage utility supporting local/session persistence.
 */
export const tokenStorage = {
  setPersistence(remember = true) {
    try {
      if (remember) {
        window.sessionStorage?.removeItem(PERSIST_KEY)
      } else {
        window.sessionStorage?.setItem(PERSIST_KEY, 'session')
      }
    } catch {
      // ignore
    }
  },
  getToken() {
    try {
      return (
        window.sessionStorage?.getItem(TOKEN_KEY) ||
        window.localStorage?.getItem(TOKEN_KEY) ||
        null
      )
    } catch {
      return null
    }
  },
  setToken(token) {
    try {
      window.localStorage?.removeItem(TOKEN_KEY)
      window.sessionStorage?.removeItem(TOKEN_KEY)
      if (token) {
        getActiveStorage()?.setItem(TOKEN_KEY, token)
      }
    } catch {
      // ignore
    }
  },
  getUser() {
    try {
      const raw =
        window.sessionStorage?.getItem(USER_KEY) ||
        window.localStorage?.getItem(USER_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  },
  setUser(user) {
    try {
      window.localStorage?.removeItem(USER_KEY)
      window.sessionStorage?.removeItem(USER_KEY)
      if (user) {
        getActiveStorage()?.setItem(USER_KEY, JSON.stringify(user))
      }
    } catch {
      // ignore
    }
  },
  clear() {
    this.setToken(null)
    this.setUser(null)
    try {
      window.sessionStorage?.removeItem(PERSIST_KEY)
    } catch {
      // ignore
    }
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
    const requestUrl = String(error.config?.url || '')
    const isAuthCredentialAttempt =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/otp/') ||
      requestUrl.includes('/auth/reset-password')

    if (status === 401 && !isAuthCredentialAttempt && tokenStorage.getToken()) {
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
      friendlyMessage = isAuthCredentialAttempt
        ? 'Invalid credentials or verification code. Please try again.'
        : 'Your session has expired. Please sign in again.'
    } else if (status >= 500) {
      friendlyMessage = 'Service is temporarily busy. Please try again shortly.'
    } else if (rawMessage) {
      friendlyMessage = sanitizeErrorMessage(
        rawMessage,
        'Unable to complete your request. Please try again.'
      )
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
