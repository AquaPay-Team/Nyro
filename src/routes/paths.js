/**
 * Centralized Route Path Constants
 */
export const PATHS = Object.freeze({
  ROOT: '/',
  LOGIN: '/login',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',

  // Admin Portal (AD only)
  ADMIN_ROOT: '/admin',
  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_PROFILE: '/admin/profile',
  ADMIN_USERS: '/admin/users',
  ADMIN_USER_DETAIL: '/admin/users/:id',
  ADMIN_KYC: '/admin/kyc',
  ADMIN_MASTER_SCHEME: '/admin/master/scheme-manager',
  ADMIN_MASTER_API: '/admin/master/api-manager',
  ADMIN_MASTER_SMS: '/admin/master/sms-master',
  ADMIN_MASTER_BANK: '/admin/master/bank-account',
  ADMIN_MASTER_PROVIDER: '/admin/master/provider-master',
  ADMIN_MASTER_PORTAL: '/admin/master/portal-master',
  ADMIN_MASTER_SERVICE: '/admin/master/service-manager',
  ADMIN_MASTER_SLIDER: '/admin/master/slider-master',
  ADMIN_MASTER_SETTLEMENT: '/admin/master/settlement-t1',
  ADMIN_FUND_TRANSFER_RETURN: '/admin/fund/transfer-return',
  ADMIN_FUND_TRANSFER_REPORT: '/admin/fund/transfer-report',
  ADMIN_FUND_RETURN_REPORT: '/admin/fund/return-report',
  ADMIN_FUND_TRANSFER_RETURN_REPORT: '/admin/fund/transfer-return-report',
  ADMIN_FUND_RUPAY_PENDING: '/admin/fund/rupay-upi-pending',

  // User Portal (SA .. RT)
  KYC: '/kyc',
  USER_ROOT: '/user',
  USER_KYC: '/user/kyc',
  USER_DASHBOARD: '/user/dashboard',
  USER_PROFILE: '/user/profile',
  USER_SETTINGS: '/user/settings',
  USER_TEAM: '/user/team',
  USER_TEAM_DETAIL: '/user/team/:id',
  USER_FUND_RUPAY: '/user/fund/rupay-load',
  USER_FUND_RETURN: '/user/fund/transfer-return',
  USER_SERVICES_ADD_MONEY: '/user/services/add-money',
  USER_SERVICES_PAYOUT: '/user/services/payout',
  USER_SERVICE_DETAIL: '/user/services/:serviceSlug',
  USER_REPORTS: '/user/reports',
  USER_STATEMENT: '/user/statement',
})
