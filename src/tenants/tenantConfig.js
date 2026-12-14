/**
 * Static registry of tenant configurations and fallback defaults.
 */
export const TENANT_REGISTRY = {
  default: {
    id: 'default',
    slug: 'default',
    name: 'NYRO Technologies',
    shortName: 'NYRO',
    title: 'NYRO Technologies — Institutional B2B Fintech Portal',
    favicon: '/tenants/default/favicon.svg',
    faviconUrl: '/tenants/default/favicon.svg',
    logoUrl: '/tenants/default/logo.svg',
    logo: {
      type: 'svg',
      url: '/tenants/default/logo.svg',
      markColor: '#243C88',
      accentColor: '#E6552B',
      subtext: 'TECHNOLOGIES',
    },
    theme: {
      colorPrimary: '#243C88',
      colorPrimaryHover: '#1E3A8A',
      colorSecondary: '#E6552B',
      colorSecondaryHover: '#D1441B',
      colorBrandNavy: '#0F1E3D',
      colorBrandTint: '#EEF2FB',
      radiusBase: '1rem',
    },
    features: {
      enableKyc: true,
      enableBilling: true,
      enableRupayUpi: true,
      enableReports: true,
      enableCommissionSlabs: true,
      enableSettlementLedger: true,
    },
  },
  'client-a': {
    id: 'client-a',
    slug: 'client-a',
    name: 'ApexPay Merchant Desk',
    shortName: 'ApexPay',
    title: 'ApexPay — White-Label B2B Portal',
    favicon: '/tenants/client-a/favicon.svg',
    faviconUrl: '/tenants/client-a/favicon.svg',
    logoUrl: '/tenants/client-a/logo.svg',
    logo: {
      type: 'text',
      text: 'AP',
      subtext: 'MERCHANT DESK',
      markColor: '#0F766E',
      accentColor: '#14B8A6',
    },
    theme: {
      colorPrimary: '#0F766E',
      colorPrimaryHover: '#115E59',
      colorSecondary: '#14B8A6',
      colorSecondaryHover: '#0D9488',
      colorBrandNavy: '#042F2E',
      colorBrandTint: '#F0FDFA',
      radiusBase: '0.875rem',
    },
    features: {
      enableKyc: true,
      enableBilling: true,
      enableRupayUpi: true,
      enableReports: true,
      enableCommissionSlabs: true,
      enableSettlementLedger: true,
    },
  },
  acme: {
    id: 'acme',
    slug: 'acme',
    name: 'Acme Payments',
    shortName: 'Acme',
    title: 'Acme Payments Portal',
    favicon: '/tenants/default/favicon.svg',
    faviconUrl: '/tenants/default/favicon.svg',
    logoUrl: '/tenants/default/logo.svg',
    logo: {
      type: 'text',
      text: 'ACME',
      subtext: 'PAYMENTS',
      markColor: '#059669',
      accentColor: '#10B981',
    },
    theme: {
      colorPrimary: '#059669',
      colorPrimaryHover: '#047857',
      colorSecondary: '#10B981',
      colorSecondaryHover: '#059669',
      colorBrandNavy: '#064E3B',
      colorBrandTint: '#ECFDF5',
      radiusBase: '0.75rem',
    },
    features: {
      enableKyc: true,
      enableBilling: true,
      enableRupayUpi: false,
      enableReports: true,
      enableCommissionSlabs: false,
      enableSettlementLedger: true,
    },
  },
  globex: {
    id: 'globex',
    slug: 'globex',
    name: 'Globex Financial',
    shortName: 'Globex',
    title: 'Globex Financial B2B Platform',
    favicon: '/tenants/default/favicon.svg',
    faviconUrl: '/tenants/default/favicon.svg',
    logoUrl: '/tenants/default/logo.svg',
    logo: {
      type: 'text',
      text: 'GLOBEX',
      subtext: 'FINANCIAL',
      markColor: '#7C3AED',
      accentColor: '#EC4899',
    },
    theme: {
      colorPrimary: '#7C3AED',
      colorPrimaryHover: '#6D28D9',
      colorSecondary: '#EC4899',
      colorSecondaryHover: '#DB2777',
      colorBrandNavy: '#2E1065',
      colorBrandTint: '#F5F3FF',
      radiusBase: '1.25rem',
    },
    features: {
      enableKyc: true,
      enableBilling: false,
      enableRupayUpi: true,
      enableReports: true,
      enableCommissionSlabs: true,
      enableSettlementLedger: false,
    },
  },
}

/**
 * Get tenant config by slug with automatic fallback to 'default'.
 */
export function getTenantConfig(slug) {
  const normalized = (slug || '').toLowerCase()
  return TENANT_REGISTRY[normalized] || TENANT_REGISTRY.default
}
