const DEFAULT_TIMEOUT_MS = 15000
const TOKEN_KEY = 'nyro_access_token'
const USER_KEY = 'nyro_auth_user'

/**
 * Normalized API error for consistent frontend error handling.
 */
export class ApiError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN_ERROR', details = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

/**
 * Centralized token & session persistence (single source of truth).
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
      // Ignore storage quota / privacy mode errors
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
      // Ignore storage errors
    }
  },
  clear() {
    this.setToken(null)
    this.setUser(null)
  },
}

let onUnauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  onUnauthorizedHandler = handler
}

const getBaseUrl = () => (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')

export const isBackendConfigured = () => Boolean(getBaseUrl())

/**
 * Centralized REST HTTP client with Bearer JWT injection, timeout, and error normalization.
 */
async function request(endpoint, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    timeout = DEFAULT_TIMEOUT_MS,
    skipAuth = false,
    params,
  } = options

  const baseUrl = getBaseUrl()
  if (!baseUrl) {
    throw new ApiError('Backend API URL is not configured (VITE_API_URL).', {
      status: 0,
      code: 'API_NOT_CONFIGURED',
    })
  }

  let url = `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`
  if (params && typeof params === 'object') {
    const search = new URLSearchParams()
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        search.append(key, String(val))
      }
    })
    const qs = search.toString()
    if (qs) url += `${url.includes('?') ? '&' : '?'}${qs}`
  }

  const controller = new AbortController()
  const timerId = setTimeout(() => controller.abort(), timeout)

  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  }

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  if (body && !isFormData && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json'
  }

  if (!skipAuth) {
    const token = tokenStorage.getToken()
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`
    }
  }

  try {
    const response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
      signal: controller.signal,
    })

    const contentType = response.headers.get('content-type') || ''
    const payload = contentType.includes('application/json')
      ? await response.json().catch(() => null)
      : await response.text().catch(() => null)

    if (!response.ok) {
      if (response.status === 401 && !skipAuth) {
        tokenStorage.clear()
        onUnauthorizedHandler?.()
      }
      const message =
        (payload && (payload.message || payload.error)) ||
        `Request failed with status ${response.status}`
      throw new ApiError(message, {
        status: response.status,
        code: payload?.code || 'HTTP_ERROR',
        details: payload?.errors || payload?.details || null,
      })
    }

    return payload
  } catch (err) {
    if (err instanceof ApiError) throw err
    if (err?.name === 'AbortError') {
      throw new ApiError('Request timed out. Please try again.', {
        status: 408,
        code: 'TIMEOUT',
      })
    }
    throw new ApiError(err?.message || 'Network error occurred.', {
      status: 0,
      code: 'NETWORK_ERROR',
    })
  } finally {
    clearTimeout(timerId)
  }
}

export const httpClient = {
  get: (endpoint, options) => request(endpoint, { ...options, method: 'GET' }),
  post: (endpoint, body, options) => request(endpoint, { ...options, method: 'POST', body }),
  put: (endpoint, body, options) => request(endpoint, { ...options, method: 'PUT', body }),
  patch: (endpoint, body, options) => request(endpoint, { ...options, method: 'PATCH', body }),
  delete: (endpoint, options) => request(endpoint, { ...options, method: 'DELETE' }),
}
