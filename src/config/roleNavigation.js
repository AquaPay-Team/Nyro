import { PATHS } from '../routes/paths'

/**
 * Role-Mapped & Feature-Flagged Sidebar Navigation Trees
 * - Admin (AD): AdminLayout routes under /admin/*
 * - User roles (SA .. RT): UserLayout routes under /user/* and /kyc
 *   Terminal role RT (Retailer) omits Roles / Downline section.
 */
export const adminNavigationConfig = [
  {
    type: 'link',
    id: 'admin-dashboard',
    label: 'Dashboard',
    icon: 'dashboard',
    path: PATHS.ADMIN_DASHBOARD,
  },
  {
    type: 'link',
    id: 'admin-profile',
    label: 'My Profile',
    icon: 'user',
    path: PATHS.ADMIN_PROFILE,
  },
  {
    type: 'link',
    id: 'admin-kyc',
    label: 'KYC Verification Queue',
    icon: 'shield',
    path: PATHS.ADMIN_KYC,
    featureKey: 'enableKyc',
  },
  {
    type: 'submenu',
    id: 'sub-admin-master',
    label: 'Master',
    icon: 'services',
    items: [
      { id: 'master-scheme', label: 'Scheme Manager', action: 'route', path: PATHS.ADMIN_MASTER_SCHEME },
      { id: 'master-api', label: 'API Manager', action: 'route', path: PATHS.ADMIN_MASTER_API },
      { id: 'master-sms', label: 'SMS Master', action: 'route', path: PATHS.ADMIN_MASTER_SMS },
      { id: 'master-bank', label: 'Bank Account', action: 'route', path: PATHS.ADMIN_MASTER_BANK },
      { id: 'master-provider', label: 'Provider Master', action: 'route', path: PATHS.ADMIN_MASTER_PROVIDER },
      { id: 'master-portal', label: 'Portal Master', action: 'route', path: PATHS.ADMIN_MASTER_PORTAL },
      { id: 'master-service', label: 'Service Manager', action: 'route', path: PATHS.ADMIN_MASTER_SERVICE },
      { id: 'master-slider', label: 'Slider Master', action: 'route', path: PATHS.ADMIN_MASTER_SLIDER },
      { id: 'master-settlement', label: 'Settlement T1', action: 'route', path: PATHS.ADMIN_MASTER_SETTLEMENT },
    ],
  },
  {
    type: 'roles-section',
    id: 'admin-roles-directory',
    label: 'Member',
    basePath: PATHS.ADMIN_USERS,
  },
  {
    type: 'submenu',
    id: 'sub-admin-fund',
    label: 'Fund',
    icon: 'fund',
    items: [
      { id: 'admin-fund-tr', label: 'Transfer / Return', action: 'route', path: PATHS.ADMIN_FUND_TRANSFER_RETURN },
      { id: 'admin-fund-t-rep', label: 'Transfer Report', action: 'route', path: PATHS.ADMIN_FUND_TRANSFER_REPORT },
      { id: 'admin-fund-r-rep', label: 'Return Report', action: 'route', path: PATHS.ADMIN_FUND_RETURN_REPORT },
      { id: 'admin-fund-tr-rep', label: 'Transfer Return Report', action: 'route', path: PATHS.ADMIN_FUND_TRANSFER_RETURN_REPORT },
      { id: 'admin-fund-rupay', label: 'Rupay UPI Pending', action: 'route', path: PATHS.ADMIN_FUND_RUPAY_PENDING },
    ],
  },
]

export const userNavigationConfig = [
  {
    type: 'link',
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'dashboard',
    path: PATHS.USER_DASHBOARD,
  },
  {
    type: 'link',
    id: 'profile',
    label: 'My Profile',
    icon: 'user',
    path: PATHS.USER_PROFILE,
  },
  {
    type: 'roles-section',
    id: 'user-team-directory',
    label: 'Downline Roles',
    basePath: PATHS.USER_TEAM,
  },
  {
    type: 'section',
    label: 'Application',
  },
  {
    type: 'submenu',
    id: 'sub-fund',
    label: 'Fund',
    icon: 'fund',
    items: [
      {
        id: 'fund-rupay-load',
        label: 'Rupay UPI Load Request',
        action: 'route',
        path: PATHS.USER_FUND_RUPAY,
        featureKey: 'enableRupayUpi',
      },
      {
        id: 'fund-transfer-return',
        label: 'Transfer Return Report',
        action: 'route',
        path: PATHS.USER_FUND_RETURN,
        featureKey: 'enableReports',
      },
    ],
  },
  {
    type: 'submenu',
    id: 'sub-services',
    label: 'Services',
    icon: 'services',
    items: [
      { id: 'svc-t360', label: 'T360', action: 'route', path: '/user/services/t360' },
      { id: 'svc-payout', label: 'Payout', action: 'route', path: PATHS.USER_SERVICES_PAYOUT },
      { id: 'svc-add', label: 'Add Money', action: 'route', path: PATHS.USER_SERVICES_ADD_MONEY },
      { id: 'svc-bbps', label: 'BBPS', action: 'route', path: '/user/services/bbps', featureKey: 'enableBilling' },
      { id: 'svc-cc', label: 'Offline Credit Card', action: 'route', path: '/user/services/offline-cc', featureKey: 'enableBilling' },
      { id: 'svc-upi-req', label: 'UPI Request', action: 'route', path: '/user/services/upi-request', featureKey: 'enableRupayUpi' },
      { id: 'svc-cms', label: 'CMS', action: 'route', path: '/user/services/cms' },
      { id: 'svc-abps', label: 'ABPS', action: 'route', path: '/user/services/abps' },
      { id: 'svc-dmt', label: 'DMT', action: 'route', path: '/user/services/dmt' },
    ],
  },
  {
    type: 'submenu',
    id: 'sub-reports',
    label: 'Transaction Report',
    icon: 'report',
    featureKey: 'enableReports',
    items: [
      { id: 'rep-all', label: 'All Transaction Report', action: 'report', reportType: 'all', title: 'All Transaction Report', path: `${PATHS.USER_REPORTS}?type=all` },
      { id: 'rep-payout', label: 'Payout Report', action: 'report', reportType: 'payout', title: 'Payout Report', path: `${PATHS.USER_REPORTS}?type=payout` },
      { id: 'rep-bbps', label: 'BBPS Report', action: 'report', reportType: 'bbps', title: 'BBPS Report', path: `${PATHS.USER_REPORTS}?type=bbps`, featureKey: 'enableBilling' },
      { id: 'rep-cc', label: 'Credit Card Report', action: 'report', reportType: 'cc', title: 'Credit Card Report', path: `${PATHS.USER_REPORTS}?type=cc`, featureKey: 'enableBilling' },
      { id: 'rep-add', label: 'Add Money Report', action: 'report', reportType: 'add', title: 'Add Money Report', path: `${PATHS.USER_REPORTS}?type=add` },
      { id: 'rep-comm', label: 'Commission Report', action: 'report', reportType: 'comm', title: 'Commission Report', path: `${PATHS.USER_REPORTS}?type=comm` },
      { id: 'rep-rupay', label: 'Rupay UPI Load Report', action: 'report', reportType: 'rupay', title: 'Rupay UPI Load Report', path: `${PATHS.USER_REPORTS}?type=rupay`, featureKey: 'enableRupayUpi' },
    ],
  },
  {
    type: 'submenu',
    id: 'sub-statement',
    label: 'Account Statement',
    icon: 'statement',
    featureKey: 'enableSettlementLedger',
    items: [
      { id: 'stmt-main-ledger', label: 'Main Ledger', action: 'statement', ledgerType: 'main', title: 'Main Ledger Statement', path: `${PATHS.USER_STATEMENT}?ledger=main` },
      { id: 'stmt-settle-ledger', label: 'Settlement Ledger', action: 'statement', ledgerType: 'settlement', title: 'Settlement Ledger Statement', path: `${PATHS.USER_STATEMENT}?ledger=settlement` },
    ],
  },
]
