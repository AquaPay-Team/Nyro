/**
 * 8-Tier Hierarchical RBAC Policy & Metadata
 * Level 0 (AD) -> Level 7 (RT)
 */
export const ROLES = Object.freeze({
  AD: 'AD',
  SA: 'SA',
  NSM: 'NSM',
  SH: 'SH',
  CNF: 'CNF',
  MD: 'MD',
  DT: 'DT',
  RT: 'RT',
})

export const ROLE_META = Object.freeze({
  [ROLES.AD]: {
    id: 1,
    level: 0,
    slug: 'AD',
    name: 'Admin / Super Admin',
    portal: '/admin',
    canManageDownline: true,
    requiresKyc: false,
  },
  [ROLES.SA]: {
    id: 2,
    level: 1,
    slug: 'SA',
    name: 'Sub Admin',
    portal: '/user',
    canManageDownline: true,
    requiresKyc: true,
  },
  [ROLES.NSM]: {
    id: 3,
    level: 2,
    slug: 'NSM',
    name: 'NSM',
    portal: '/user',
    canManageDownline: true,
    requiresKyc: true,
  },
  [ROLES.SH]: {
    id: 4,
    level: 3,
    slug: 'SH',
    name: 'State Head',
    portal: '/user',
    canManageDownline: true,
    requiresKyc: true,
  },
  [ROLES.CNF]: {
    id: 5,
    level: 4,
    slug: 'CNF',
    name: 'CNF / CHF',
    portal: '/user',
    canManageDownline: true,
    requiresKyc: true,
  },
  [ROLES.MD]: {
    id: 6,
    level: 5,
    slug: 'MD',
    name: 'Master Distributor',
    portal: '/user',
    canManageDownline: true,
    requiresKyc: true,
  },
  [ROLES.DT]: {
    id: 7,
    level: 6,
    slug: 'DT',
    name: 'Distributor',
    portal: '/user',
    canManageDownline: true,
    requiresKyc: true,
  },
  [ROLES.RT]: {
    id: 8,
    level: 7,
    slug: 'RT',
    name: 'Retailer',
    portal: '/user',
    canManageDownline: false,
    requiresKyc: true,
  },
})

export const ROLE_LIST = Object.freeze(
  Object.values(ROLE_META).sort((a, b) => a.level - b.level)
)

export const USER_PORTAL_ROLES = Object.freeze([
  ROLES.SA,
  ROLES.NSM,
  ROLES.SH,
  ROLES.CNF,
  ROLES.MD,
  ROLES.DT,
  ROLES.RT,
])

export const ALL_ROLES = Object.freeze(Object.values(ROLES))

const ID_TO_SLUG = Object.freeze({
  '1': ROLES.AD,
  '2': ROLES.SA,
  '3': ROLES.NSM,
  '4': ROLES.SH,
  '5': ROLES.CNF,
  '6': ROLES.MD,
  '7': ROLES.DT,
  '8': ROLES.RT,
})

const ALIAS_TO_SLUG = Object.freeze({
  ad: ROLES.AD,
  admin: ROLES.AD,
  administrator: ROLES.AD,
  super_admin: ROLES.AD,
  superadmin: ROLES.AD,
  admin_super_admin: ROLES.AD,
  sa: ROLES.SA,
  sub_admin: ROLES.SA,
  subadmin: ROLES.SA,
  nsm: ROLES.NSM,
  nsm_nsh: ROLES.NSM,
  nsh: ROLES.NSM,
  national_state_manager: ROLES.NSM,
  sh: ROLES.SH,
  state_head: ROLES.SH,
  cnf: ROLES.CNF,
  c_f: ROLES.CNF,
  chf: ROLES.CNF,
  cnf_chf: ROLES.CNF,
  md: ROLES.MD,
  master_distributor: ROLES.MD,
  manager: ROLES.MD,
  dt: ROLES.DT,
  distributor: ROLES.DT,
  rt: ROLES.RT,
  retailer: ROLES.RT,
  user: ROLES.RT,
})

export const ROLE_LABELS = Object.freeze(
  ROLE_LIST.reduce((acc, item) => {
    acc[item.slug] = item.name
    return acc
  }, {})
)

/**
 * Normalizes numeric IDs (1..8), legacy strings, or display names into canonical slugs (AD..RT).
 */
export function normalizeRole(role) {
  if (role === undefined || role === null || role === '') return ROLES.RT
  if (typeof role === 'object') {
    return normalizeRole(
      role.role_slug ??
        role.slug ??
        role.role ??
        role.role_id ??
        role.roleId ??
        role.id ??
        role.role_name ??
        role.name
    )
  }
  const str = String(role).trim()
  if (ID_TO_SLUG[str]) return ID_TO_SLUG[str]
  const key = str.toLowerCase().replace(/[\s/.-]+/g, '_')
  return ALIAS_TO_SLUG[key] || ROLES.RT
}

export function getRoleMeta(role) {
  const slug = normalizeRole(role)
  return ROLE_META[slug] || ROLE_META[ROLES.RT]
}

export function getRoleById(roleId) {
  const slug = ID_TO_SLUG[String(roleId)]
  return slug ? ROLE_META[slug] : null
}

export function isRecognizedRole(roleOrUser) {
  const raw =
    typeof roleOrUser === 'object' && roleOrUser !== null
      ? roleOrUser.role_id ?? roleOrUser.roleId ?? roleOrUser.role ?? roleOrUser.slug
      : roleOrUser
  if (raw === undefined || raw === null || raw === '') return false
  const str = String(raw).trim()
  if (ID_TO_SLUG[str]) return true
  const key = str.toLowerCase().replace(/[\s/.-]+/g, '_')
  return Boolean(ALIAS_TO_SLUG[key])
}

export function isAdminRole(role) {
  return normalizeRole(role) === ROLES.AD
}

export function isNormalUserRole(roleOrUser) {
  return isRecognizedRole(roleOrUser) && !isAdminRole(roleOrUser)
}

export function canManageDownline(role) {
  return Boolean(getRoleMeta(role).canManageDownline)
}

export function requiresKycGate(role) {
  return Boolean(getRoleMeta(role).requiresKyc)
}

export function getPortalBasePath(role) {
  return getRoleMeta(role).portal || '/user'
}

export function canManageRole(actorRole, targetRole) {
  const actor = getRoleMeta(actorRole)
  const target = getRoleMeta(targetRole)
  return actor.level < target.level
}

export function getDescendantRoles(role) {
  const actor = getRoleMeta(role)
  if (!actor.canManageDownline) return []
  return ROLE_LIST.filter((item) => item.level > actor.level)
}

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

const DOWNLINE_MANAGER_PERMISSIONS = [
  PERMISSIONS.VIEW_DASHBOARD,
  PERMISSIONS.VIEW_TRANSACTIONS,
  PERMISSIONS.CREATE_TRANSACTION,
  PERMISSIONS.EXPORT_TRANSACTIONS,
  PERMISSIONS.MANAGE_WALLET,
  PERMISSIONS.VIEW_REPORTS,
  PERMISSIONS.MANAGE_PROFILE,
  PERMISSIONS.VIEW_KYC,
  PERMISSIONS.MANAGE_USERS,
]

export const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.AD]: Object.values(PERMISSIONS),
  [ROLES.SA]: DOWNLINE_MANAGER_PERMISSIONS,
  [ROLES.NSM]: DOWNLINE_MANAGER_PERMISSIONS,
  [ROLES.SH]: DOWNLINE_MANAGER_PERMISSIONS,
  [ROLES.CNF]: DOWNLINE_MANAGER_PERMISSIONS,
  [ROLES.MD]: DOWNLINE_MANAGER_PERMISSIONS,
  [ROLES.DT]: DOWNLINE_MANAGER_PERMISSIONS,
  [ROLES.RT]: [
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
  const slug = normalizeRole(user)
  return ROLE_PERMISSIONS[slug] || ROLE_PERMISSIONS[ROLES.RT]
}
