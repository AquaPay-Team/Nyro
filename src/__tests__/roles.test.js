import { describe, it, expect } from 'vitest'
import {
  ROLES,
  PERMISSIONS,
  normalizeRole,
  getDescendantRoles,
  canManageRole,
  canManageDownline,
  isAdminRole,
  resolvePermissionsForUser,
} from '../constants/roles'

describe('8-tier hierarchical roles policy', () => {
  it('normalizes IDs, slugs, display names, and legacy aliases', () => {
    expect(normalizeRole(1)).toBe(ROLES.AD)
    expect(normalizeRole('super_admin')).toBe(ROLES.AD)
    expect(normalizeRole('Sub Admin')).toBe(ROLES.SA)
    expect(normalizeRole(3)).toBe(ROLES.NSM)
    expect(normalizeRole('State Head')).toBe(ROLES.SH)
    expect(normalizeRole('CNF / CHF')).toBe(ROLES.CNF)
    expect(normalizeRole('Master Distributor')).toBe(ROLES.MD)
    expect(normalizeRole('manager')).toBe(ROLES.MD)
    expect(normalizeRole(7)).toBe(ROLES.DT)
    expect(normalizeRole('user')).toBe(ROLES.RT)
    expect(normalizeRole('')).toBe(ROLES.RT)
    expect(normalizeRole({ id: 5, role_id: 1, role_slug: 'AD', name: 'Admin' })).toBe(ROLES.AD)
    expect(normalizeRole({ id: 99, role_id: 4, role_name: 'State Head' })).toBe(ROLES.SH)
  })

  it('enforces downward-only management hierarchy and terminal RT node', () => {
    expect(isAdminRole(ROLES.AD)).toBe(true)
    expect(isAdminRole(ROLES.SA)).toBe(false)

    expect(canManageRole(ROLES.AD, ROLES.RT)).toBe(true)
    expect(canManageRole(ROLES.MD, ROLES.DT)).toBe(true)
    expect(canManageRole(ROLES.DT, ROLES.MD)).toBe(false)
    expect(canManageRole(ROLES.RT, ROLES.RT)).toBe(false)

    expect(canManageDownline(ROLES.AD)).toBe(true)
    expect(canManageDownline(ROLES.DT)).toBe(true)
    expect(canManageDownline(ROLES.RT)).toBe(false)

    expect(getDescendantRoles(ROLES.AD)).toHaveLength(7)
    expect(getDescendantRoles(ROLES.DT).map((r) => r.slug)).toEqual([ROLES.RT])
    expect(getDescendantRoles(ROLES.RT)).toEqual([])
  })

  it('resolves role permissions cleanly for AD vs RT', () => {
    const adminPerms = resolvePermissionsForUser({ role: ROLES.AD })
    const retailerPerms = resolvePermissionsForUser({ role: ROLES.RT })

    expect(adminPerms).toContain(PERMISSIONS.APPROVE_KYC)
    expect(adminPerms).toContain(PERMISSIONS.MANAGE_USERS)
    expect(retailerPerms).not.toContain(PERMISSIONS.APPROVE_KYC)
    expect(retailerPerms).not.toContain(PERMISSIONS.MANAGE_USERS)
    expect(retailerPerms).toContain(PERMISSIONS.VIEW_DASHBOARD)
  })
})
