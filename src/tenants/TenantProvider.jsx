import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react'
import { ENV } from '../config/env'
import { isSafeUrl } from '../utils/formatters'
import { normalizeAndValidateTenantSlug, resolveTenantSlug } from './tenantResolver'
import { getTenantConfig } from './tenantConfig'

const TenantContext = createContext(null)

/**
 * TenantProvider:
 * 1. Resolves tenant slug at runtime (?tenant= / sessionStorage / domain / subdomain).
 * 2. Optionally fetches remote bootstrap overrides from VITE_TENANT_BOOTSTRAP_URL.
 * 3. Injects CSS variables into :root and updates document.title + favicon.
 * 4. Exposes tenant metadata, feature checks, and runtime switcher.
 */
export function TenantProvider({ children }) {
  const [tenantSlug, setTenantSlug] = useState(() => resolveTenantSlug())
  const [remoteOverrides, setRemoteOverrides] = useState(null)

  const baseTenant = useMemo(() => getTenantConfig(tenantSlug), [tenantSlug])

  useEffect(() => {
    setRemoteOverrides(null)
    if (!ENV.TENANT_BOOTSTRAP_URL) return

    const controller = new AbortController()
    fetch(ENV.TENANT_BOOTSTRAP_URL, {
      headers: { 'X-Tenant-ID': tenantSlug, Accept: 'application/json' },
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        const data = payload?.data || payload
        if (data && typeof data === 'object') {
          setRemoteOverrides(data)
        }
      })
      .catch(() => {
        // Non-blocking fallback to static tenant registry
      })

    return () => controller.abort()
  }, [tenantSlug])

  const tenant = useMemo(() => {
    if (!remoteOverrides) return baseTenant
    return {
      ...baseTenant,
      ...remoteOverrides,
      theme: { ...baseTenant.theme, ...(remoteOverrides.theme || {}) },
      features: { ...baseTenant.features, ...(remoteOverrides.features || {}) },
    }
  }, [baseTenant, remoteOverrides])

  useEffect(() => {
    const root = document.documentElement
    const theme = tenant.theme

    if (theme) {
      if (theme.colorPrimary) {
        root.style.setProperty('--brand-primary', theme.colorPrimary)
        root.style.setProperty('--color-primary', theme.colorPrimary)
        root.style.setProperty('--primary', theme.colorPrimary)
        root.style.setProperty('--color-blue-600', theme.colorPrimary)
      }
      if (theme.colorPrimaryHover) {
        root.style.setProperty('--brand-primary-hover', theme.colorPrimaryHover)
        root.style.setProperty('--color-blue-700', theme.colorPrimaryHover)
      }
      if (theme.colorSecondary) {
        root.style.setProperty('--brand-accent', theme.colorSecondary)
        root.style.setProperty('--color-secondary', theme.colorSecondary)
        root.style.setProperty('--secondary', theme.colorSecondary)
      }
      if (theme.colorBrandNavy) {
        root.style.setProperty('--brand-navy', theme.colorBrandNavy)
      }
      if (theme.colorBrandTint) {
        root.style.setProperty('--brand-tint', theme.colorBrandTint)
      }
      if (theme.radiusBase) {
        root.style.setProperty('--radius-base', theme.radiusBase)
      }
    }

    if (tenant.title) {
      document.title = tenant.title
    }

    const iconHref = tenant.faviconUrl || tenant.favicon
    if (iconHref && isSafeUrl(iconHref)) {
      let link = document.querySelector("link[rel~='icon']")
      if (!link) {
        link = document.createElement('link')
        link.rel = 'icon'
        document.getElementsByTagName('head')[0].appendChild(link)
      }
      link.href = iconHref
    }
  }, [tenant])

  const switchTenant = useCallback((slug) => {
    const normalized = normalizeAndValidateTenantSlug(slug)
    if (!normalized) return
    try {
      window.sessionStorage?.setItem('nyro_active_tenant', normalized)
    } catch {
      // ignore
    }
    setTenantSlug(normalized)
  }, [])

  const isFeatureEnabled = useCallback(
    (featureKey) => {
      if (!featureKey) return true
      return Boolean(tenant.features?.[featureKey] ?? true)
    },
    [tenant.features]
  )

  const value = useMemo(
    () => ({
      tenant,
      tenantSlug: tenant.slug,
      slug: tenant.slug,
      features: tenant.features || {},
      isFeatureEnabled,
      switchTenant,
    }),
    [tenant, isFeatureEnabled, switchTenant]
  )

  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>
}

const defaultTenantContext = {
  tenant: getTenantConfig('default'),
  tenantSlug: 'default',
  slug: 'default',
  features: getTenantConfig('default').features || {},
  isFeatureEnabled: () => true,
  switchTenant: () => {},
}

export function useTenant() {
  const context = useContext(TenantContext)
  if (!context) {
    return defaultTenantContext
  }
  return context
}
