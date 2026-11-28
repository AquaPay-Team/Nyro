import { ENV } from '../config/env'

/**
 * Resolves tenant slug at runtime:
 * 1. URL query param `?tenant=slug` (for local development & testing)
 * 2. Subdomain (`client-a.app.com` -> `client-a`)
 * 3. Fallback to `default` or ENV.DEFAULT_TENANT
 */
export function resolveTenantSlug() {
  if (typeof window === 'undefined') return ENV.DEFAULT_TENANT

  // 1. Query parameter (?tenant=slug)
  try {
    const params = new URLSearchParams(window.location.search)
    const queryTenant = params.get('tenant')
    if (queryTenant && /^[a-zA-Z0-9_-]+$/.test(queryTenant)) {
      return queryTenant.toLowerCase()
    }
  } catch {
    // ignore query parsing errors
  }

  // 2. Subdomain resolution
  try {
    const hostname = window.location.hostname
    // Avoid IP addresses or simple 'localhost'
    if (hostname && !hostname.startsWith('localhost') && !/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
      const parts = hostname.split('.')
      // e.g. client-a.app.com -> parts length >= 3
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

  // 3. Fallback
  return ENV.DEFAULT_TENANT
}
