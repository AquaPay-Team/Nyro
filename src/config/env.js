/**
 * App-wide environment constants
 */
export const ENV = Object.freeze({
  API_URL: (import.meta.env.VITE_API_URL || '').replace(/\/+$/, ''),
  DEFAULT_TENANT: import.meta.env.VITE_DEFAULT_TENANT || 'default',
  TENANT_BOOTSTRAP_URL: (import.meta.env.VITE_TENANT_BOOTSTRAP_URL || '').replace(/\/+$/, ''),
  IS_DEV: Boolean(import.meta.env.DEV),
})
