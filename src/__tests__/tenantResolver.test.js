import { describe, it, expect, beforeEach } from 'vitest'
import { resolveTenantSlug, clearPersistedTenant } from '../tenants/tenantResolver'

describe('tenantResolver', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    window.history.replaceState({}, '', '/')
  })

  it('resolves ?tenant= query param and persists across navigation in sessionStorage', () => {
    window.history.replaceState({}, '', '/?tenant=client-a')
    expect(resolveTenantSlug()).toBe('client-a')

    window.history.replaceState({}, '', '/user/dashboard')
    expect(resolveTenantSlug()).toBe('client-a')

    clearPersistedTenant()
    expect(resolveTenantSlug()).toBe('default')
  })

  it('falls back cleanly to default on localhost when no tenant param is set', () => {
    expect(resolveTenantSlug()).toBe('default')
  })
})
