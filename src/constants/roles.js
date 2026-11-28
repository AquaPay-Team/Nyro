export const ROLES = Object.freeze({
  SUPER_ADMIN: 'Super Admin',
  MASTER_DISTRIBUTOR: 'Master Distributor',
  DISTRIBUTOR: 'Distributor',
  RETAILER: 'Retailer',
})

export const PERMISSIONS = Object.freeze({
  VIEW_DASHBOARD: 'dashboard:view',
  VIEW_TRANSACTIONS: 'transactions:view',
  CREATE_TRANSACTION: 'transactions:create',
  EXPORT_TRANSACTIONS: 'transactions:export',
  MANAGE_WALLET: 'wallet:manage',
  VIEW_REPORTS: 'reports:view',
  MANAGE_PROFILE: 'profile:manage',
  VIEW_KYC: 'kyc:view',
  APPROVE_KYC: 'kyc:approve',
  MANAGE_USERS: 'users:manage',
})

/**
 * Centralized role-to-permission mapping (used as fallback when backend does not send explicit permissions).
 */
export const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.SUPER_ADMIN]: Object.values(PERMISSIONS),
  [ROLES.MASTER_DISTRIBUTOR]: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_TRANSACTIONS,
    PERMISSIONS.EXPORT_TRANSACTIONS,
    PERMISSIONS.MANAGE_WALLET,
    PERMISSIONS.VIEW_REPORTS,
    PERMISSIONS.MANAGE_PROFILE,
    PERMISSIONS.VIEW_KYC,
    PERMISSIONS.MANAGE_USERS,
  ],
  [ROLES.DISTRIBUTOR]: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_TRANSACTIONS,
    PERMISSIONS.EXPORT_TRANSACTIONS,
    PERMISSIONS.MANAGE_WALLET,
    PERMISSIONS.VIEW_REPORTS,
    PERMISSIONS.MANAGE_PROFILE,
    PERMISSIONS.VIEW_KYC,
    PERMISSIONS.MANAGE_USERS,
  ],
  [ROLES.RETAILER]: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_TRANSACTIONS,
    PERMISSIONS.CREATE_TRANSACTION,
    PERMISSIONS.EXPORT_TRANSACTIONS,
    PERMISSIONS.MANAGE_WALLET,
    PERMISSIONS.VIEW_REPORTS,
    PERMISSIONS.MANAGE_PROFILE,
    PERMISSIONS.VIEW_KYC,
  ],
})

export function resolvePermissionsForUser(user) {
  if (!user) return []
  if (Array.isArray(user.permissions) && user.permissions.length > 0) {
    return user.permissions
  }
  return ROLE_PERMISSIONS[user.role] || ROLE_PERMISSIONS[ROLES.RETAILER]
}
