/**
 * Single source of truth re-export for 8-tier RBAC roles and helpers.
 */
export {
  ROLES,
  ROLE_META,
  ROLE_LIST,
  USER_PORTAL_ROLES,
  ALL_ROLES,
  ROLE_LABELS,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  normalizeRole,
  getRoleMeta,
  getRoleById,
  isAdminRole,
  canManageDownline,
  requiresKycGate,
  getPortalBasePath,
  canManageRole,
  getDescendantRoles,
  resolvePermissionsForUser,
} from '../constants/roles'
