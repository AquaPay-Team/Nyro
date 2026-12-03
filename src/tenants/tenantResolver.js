import { ENV } from '../config/env'

const SESSION_TENANT_KEY = 'nyro_active_tenant'

const CUSTOM_DOMAIN_MAP = Object.freeze({
  'portal.clienta.com': 'client-a',
  'portal.acme.com': 'acme',
  'portal.globex.com': 'globex',
})

/**
 * Resolves tenant slug at runtime in priority order:
 * 1. URL query param `?tenant=<slug>` (persisted in sessionStorage across navigation)
 * 2. Environment override VITE_DEFAULT_TENANT (when explicitly set to non-default)
 * 3. Custom domain lookup or subdomain extraction (`client-a.app.com` -> `client-a`)
 * 4. Fallback to `default`
 */
export function resolveTenantSlug() {
  if (typeof window === 'undefined') return ENV.DEFAULT_TENANT || 'default'

  // 1. Query parameter (?tenant=slug) + sessionStorage persistence
  try {
    const params = new URLSearchParams(window.location.search)
    const queryTenant = params.get('tenant')
    if (queryTenant && /^[a-zA-Z0-9_-]+$/.test(queryTenant)) {
      const normalized = queryTenant.toLowerCase()
      window.sessionStorage?.setItem(SESSION_TENANT_KEY, normalized)
      return normalized
    }
    const storedTenant = window.sessionStorage?.getItem(SESSION_TENANT_KEY)
    if (storedTenant && /^[a-zA-Z0-9_-]+$/.test(storedTenant)) {
      return storedTenant.toLowerCase()
    }
  } catch {
    // ignore storage/query errors
  }

  // 2. Explicit environment override
  if (ENV.DEFAULT_TENANT && ENV.DEFAULT_TENANT !== 'default') {
    return ENV.DEFAULT_TENANT.toLowerCase()
  }

  // 3. Custom domain & Subdomain resolution
  try {
    const hostname = (window.location.hostname || '').toLowerCase()
    if (CUSTOM_DOMAIN_MAP[hostname]) {
      return CUSTOM_DOMAIN_MAP[hostname]
    }
    if (hostname && !hostname.startsWith('localhost') && !/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
      const parts = hostname.split('.')
      if (parts.length >= 3) {
        const subdomain = parts[0].toLowerCase()
        if (subdomain !== 'www' && subdomain !== 'app' && subdomain !== 'api') {
          return subdomain
        }
      }
    }
  } catch {
    // ignore hostname errors
  }

  // 4. Fallback
  return 'default'
}

export function clearPersistedTenant() {
  try {
    window.sessionStorage?.removeItem(SESSION_TENANT_KEY)
  } catch {
    // ignore
  }
}
