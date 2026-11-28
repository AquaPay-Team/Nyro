/**
 * Application User Roles (Standard across all tenants)
 */
export const ROLES = Object.freeze({
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  MANAGER: 'manager',
  USER: 'user',
})

/**
 * Normalizes any backend or legacy role representation to canonical roles.
 */
export function normalizeRole(role) {
  if (!role) return ROLES.USER
  const key = String(role).trim().toLowerCase().replace(/[\s-]+/g, '_')
  if (['super_admin', 'superadmin'].includes(key)) return ROLES.SUPER_ADMIN
  if (['admin', 'administrator'].includes(key)) return ROLES.ADMIN
  if (['manager', 'master_distributor', 'distributor'].includes(key)) return ROLES.MANAGER
  return ROLES.USER
}

/**
 * Standard role labels for display
 */
export const ROLE_LABELS = Object.freeze({
  [ROLES.SUPER_ADMIN]: 'Super Admin',
  [ROLES.ADMIN]: 'Administrator',
  [ROLES.MANAGER]: 'Manager',
  [ROLES.USER]: 'User / Retailer',
})

/**
 * Hierarchy rank for checking permissions
 */
export const ROLE_HIERARCHY_LEVEL = Object.freeze({
  [ROLES.SUPER_ADMIN]: 4,
  [ROLES.ADMIN]: 3,
  [ROLES.MANAGER]: 2,
  [ROLES.USER]: 1,
})

export function canManageRole(actorRole, targetRole) {
  const actorLevel = ROLE_HIERARCHY_LEVEL[normalizeRole(actorRole)] || 0
  const targetLevel = ROLE_HIERARCHY_LEVEL[normalizeRole(targetRole)] || 0
  return actorLevel > targetLevel
}
