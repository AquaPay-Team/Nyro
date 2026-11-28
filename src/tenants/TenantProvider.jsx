import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { resolveTenantSlug } from './tenantResolver'
import { getTenantConfig } from './tenantConfig'

const TenantContext = createContext(null)

/**
 * TenantProvider:
 * 1. Resolves tenant slug at runtime (query param or subdomain).
 * 2. Injects dynamic CSS variables for white-label styling into document.documentElement.
 * 3. Dynamically updates document.title and favicon.
 * 4. Provides tenant metadata and feature flags to the entire application.
 */
export function TenantProvider({ children }) {
  const [tenantSlug, setTenantSlug] = useState(() => resolveTenantSlug())

  const tenant = useMemo(() => getTenantConfig(tenantSlug), [tenantSlug])

  // Runtime theming: update CSS variables and document metadata
  useEffect(() => {
    const root = document.documentElement
    const theme = tenant.theme

    if (theme) {
      if (theme.colorPrimary) {
        root.style.setProperty('--brand-primary', theme.colorPrimary)
        root.style.setProperty('--color-primary', theme.colorPrimary)
      }
      if (theme.colorPrimaryHover) {
        root.style.setProperty('--brand-primary-hover', theme.colorPrimaryHover)
      }
      if (theme.colorSecondary) {
        root.style.setProperty('--brand-accent', theme.colorSecondary)
        root.style.setProperty('--color-secondary', theme.colorSecondary)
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

    // Update document title
    if (tenant.title) {
      document.title = tenant.title
    }

    // Update favicon if provided
    if (tenant.favicon) {
      let link = document.querySelector("link[rel~='icon']")
      if (!link) {
        link = document.createElement('link')
        link.rel = 'icon'
        document.getElementsByTagName('head')[0].appendChild(link)
      }
      link.href = tenant.favicon
    }
  }, [tenant])

  const switchTenant = (slug) => {
    setTenantSlug(slug)
  }

  const value = useMemo(
    () => ({
      tenant,
      tenantSlug: tenant.slug,
      features: tenant.features || {},
      switchTenant,
    }),
    [tenant]
  )

  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>
}

const defaultTenantContext = {
  tenant: getTenantConfig('default'),
  tenantSlug: 'default',
  features: getTenantConfig('default').features || {},
  switchTenant: () => {},
}

export function useTenant() {
  const context = useContext(TenantContext)
  if (!context) {
    return defaultTenantContext
  }
  return context
}
