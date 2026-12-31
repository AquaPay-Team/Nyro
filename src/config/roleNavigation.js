import { PATHS } from '../routes/paths'

const buildReportSubmenuItems = (basePath, prefix = 'rep') => [
  { id: `${prefix}-all`, label: 'All Transaction Report', action: 'report', reportType: 'all', title: 'All Transaction Report', path: `${basePath}?type=all` },
  { id: `${prefix}-payout`, label: 'Payout Report', action: 'report', reportType: 'payout', title: 'Payout Report', path: `${basePath}?type=payout` },
  { id: `${prefix}-upipayout`, label: 'UPI Payout Report', action: 'report', reportType: 'upipayout', title: 'UPI Payout Report', path: `${basePath}?type=upipayout` },
  { id: `${prefix}-bbps`, label: 'BBPS Report', action: 'report', reportType: 'bbps', title: 'BBPS Report', path: `${basePath}?type=bbps`, featureKey: 'enableBilling' },
  { id: `${prefix}-cc`, label: 'Credit Card Report', action: 'report', reportType: 'cc', title: 'Credit Card Report', path: `${basePath}?type=cc`, featureKey: 'enableBilling' },
  { id: `${prefix}-add`, label: 'Add Money Report', action: 'report', reportType: 'add', title: 'Add Money Report', path: `${basePath}?type=add` },
  { id: `${prefix}-comm`, label: 'Commission Report', action: 'report', reportType: 'comm', title: 'Commission Report', path: `${basePath}?type=comm` },
  { id: `${prefix}-rupay`, label: 'Rupay UPI Load Report', action: 'report', reportType: 'rupay', title: 'Rupay UPI Load Report', path: `${basePath}?type=rupay`, featureKey: 'enableRupayUpi', portalCode: 'rupayqr' },
]

const buildStatementSubmenuItems = (basePath, prefix = 'stmt') => [
  { id: `${prefix}-main-ledger`, label: 'Main Ledger', action: 'statement', ledgerType: 'main', title: 'Main Ledger Statement', path: `${basePath}?ledger=main` },
  { id: `${prefix}-settle-ledger`, label: 'Settlement Ledger', action: 'statement', ledgerType: 'settlement', title: 'Settlement Ledger Statement', path: `${basePath}?ledger=settlement` },
]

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
  {
    type: 'submenu',
    id: 'sub-admin-reports',
    label: 'Transaction Report',
    icon: 'report',
    featureKey: 'enableReports',
    items: buildReportSubmenuItems(PATHS.ADMIN_REPORTS, 'admin-rep'),
  },
  {
    type: 'submenu',
    id: 'sub-admin-statement',
    label: 'Account Statement',
    icon: 'statement',
    featureKey: 'enableSettlementLedger',
    items: buildStatementSubmenuItems(PATHS.ADMIN_STATEMENT, 'admin-stmt'),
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
        portalCode: 'rupayqr',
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
      { id: 'svc-payout', label: 'Payout', action: 'route', path: PATHS.USER_SERVICES_PAYOUT, portalCode: 'upipayout' },
      { id: 'svc-upi-payout', label: 'UPI Payout', action: 'route', path: PATHS.USER_SERVICES_UPI_PAYOUT, portalCode: 'upipayout' },
      { id: 'svc-add', label: 'Add Money', action: 'route', path: PATHS.USER_SERVICES_ADD_MONEY, portalCode: 'addmoney' },
      { id: 'svc-bbps', label: 'BBPS', action: 'route', path: '/user/services/bbps', featureKey: 'enableBilling', portalCode: 'nixafinbbps' },
      { id: 'svc-cc', label: 'Offline Credit Card', action: 'route', path: '/user/services/offline-cc', featureKey: 'enableBilling', portalCode: 'creditcard' },
    ],
  },
  {
    type: 'submenu',
    id: 'sub-reports',
    label: 'Transaction Report',
    icon: 'report',
    featureKey: 'enableReports',
    items: buildReportSubmenuItems(PATHS.USER_REPORTS, 'rep'),
  },
  {
    type: 'submenu',
    id: 'sub-statement',
    label: 'Account Statement',
    icon: 'statement',
    featureKey: 'enableSettlementLedger',
    items: buildStatementSubmenuItems(PATHS.USER_STATEMENT, 'stmt'),
  },
]
