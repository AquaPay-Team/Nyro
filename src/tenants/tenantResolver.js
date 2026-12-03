import { ENV } from '../config/env'
import { TENANT_REGISTRY } from './tenantConfig'

const SESSION_TENANT_KEY = 'nyro_active_tenant'
const TENANT_SLUG_RE = /^[a-zA-Z0-9_-]+$/

/**
 * Normalizes and validates a tenant slug against allowed format and known tenants.
 */
export function normalizeAndValidateTenantSlug(rawSlug, { requireKnown = true } = {}) {
  const cleaned = String(rawSlug || '').trim().toLowerCase()
  if (!cleaned || !TENANT_SLUG_RE.test(cleaned)) return null
  if (requireKnown && !Object.prototype.hasOwnProperty.call(TENANT_REGISTRY, cleaned)) {
    return null
  }
  return cleaned
}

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
  if (typeof window === 'undefined') {
    return normalizeAndValidateTenantSlug(ENV.DEFAULT_TENANT, { requireKnown: false }) || 'default'
  }

  // 1. Query parameter (?tenant=slug) + sessionStorage persistence
  try {
    const params = new URLSearchParams(window.location.search)
    const queryTenant = normalizeAndValidateTenantSlug(params.get('tenant'))
    if (queryTenant) {
      window.sessionStorage?.setItem(SESSION_TENANT_KEY, queryTenant)
      return queryTenant
    }
    const storedTenant = normalizeAndValidateTenantSlug(
      window.sessionStorage?.getItem(SESSION_TENANT_KEY)
    )
    if (storedTenant) {
      return storedTenant
    }
  } catch {
    // ignore storage/query errors
  }

  // 2. Explicit environment override
  const envTenant = normalizeAndValidateTenantSlug(ENV.DEFAULT_TENANT)
  if (envTenant && envTenant !== 'default') {
    return envTenant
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
        const subdomain = normalizeAndValidateTenantSlug(parts[0])
        if (subdomain && subdomain !== 'www' && subdomain !== 'app' && subdomain !== 'api') {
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
