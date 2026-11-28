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
 * Production-ready Axios instance configured for PHP Laravel Multi-Tenant backends:
 * - Injects `X-Tenant-ID` header derived from the resolved tenant slug
 * - Injects `Authorization: Bearer <token>`
 * - Unwraps standard Laravel responses
 * - Handles 401 unauthenticated requests cleanly
 */
export const apiClient = axios.create({
  baseURL: ENV.API_URL || '',
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

// Request Interceptor: Attach X-Tenant-ID and Bearer Token
apiClient.interceptors.request.use(
  (config) => {
    // 1. Inject Tenant Header
    const tenantSlug = resolveTenantSlug()
    if (tenantSlug) {
      config.headers['X-Tenant-ID'] = tenantSlug
    }

    // 2. Inject Bearer Token
    const token = tokenStorage.getToken()
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  (error) => Promise.reject(error)
)

// Response Interceptor: Standardize responses and 401 handling
apiClient.interceptors.response.use(
  (response) => {
    // Return data directly (handles standard Laravel JsonResource wrapper)
    return response.data
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      tokenStorage.clear()
      onUnauthorizedCallback?.()
    }
    const rawMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      ''

    let friendlyMessage = 'Unable to complete your request. Please try again.'
    const status = error.response?.status

    if (status === 404) {
      friendlyMessage = 'The requested resource was not found.'
    } else if (status === 403) {
      friendlyMessage = 'You do not have permission to perform this action.'
    } else if (status === 401) {
      friendlyMessage = 'Your session has expired. Please sign in again.'
    } else if (status >= 500) {
      friendlyMessage = 'Service is temporarily busy. Please try again shortly.'
    } else if (rawMessage && !/sql|exception|stack|undefined|null|jwt/i.test(rawMessage)) {
      friendlyMessage = rawMessage
    }

    return Promise.reject(new Error(friendlyMessage))
  }
)

export const isBackendConfigured = () => Boolean(ENV.API_URL)
