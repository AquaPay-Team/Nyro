/**
 * Navigation Menu & Application Feature Configuration
 * This file maintains the structural UI routes and action descriptors
 * without mock balances, users, or fabricated transaction records.
 */

export const navigationConfig = [
  {
    type: 'link',
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'dashboard',
    view: 'dashboard',
  },
  {
    type: 'link',
    id: 'profile',
    label: 'My Profile',
    icon: 'user',
    view: 'profile',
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
        action: 'view',
        view: 'rupay-upi',
      },
      {
        id: 'fund-transfer-return',
        label: 'Transfer Return Report',
        action: 'view',
        view: 'transfer-return',
      },
    ],
  },
  {
    type: 'submenu',
    id: 'sub-services',
    label: 'Services',
    icon: 'services',
    items: [
      { id: 'svc-payout', label: 'Payout', action: 'view', view: 'payout' },
      { id: 'svc-add', label: 'Add Money', action: 'view', view: 'add-money' },
      { id: 'svc-bbps', label: 'BBPS', action: 'modal', service: 'BBPS' },
      { id: 'svc-cc', label: 'Offline Credit Card', action: 'modal', service: 'Offline Credit Card' },
      { id: 'svc-cms', label: 'CMS', action: 'modal', service: 'CMS' },
      { id: 'svc-aeps', label: 'AEPS', action: 'modal', service: 'AEPS' },
    ],
  },
  {
    type: 'submenu',
    id: 'sub-reports',
    label: 'Transaction Report',
    icon: 'report',
    items: [
      { id: 'rep-all', label: 'All Transaction Report', action: 'report', reportType: 'all', title: 'All Transaction Report' },
      { id: 'rep-payout', label: 'Payout Report', action: 'report', reportType: 'payout', title: 'Payout Report' },
      { id: 'rep-bbps', label: 'BBPS Report', action: 'report', reportType: 'bbps', title: 'BBPS Report' },
      { id: 'rep-cc', label: 'Credit Card Report', action: 'report', reportType: 'cc', title: 'Credit Card Report' },
      { id: 'rep-add', label: 'Add Money Report', action: 'report', reportType: 'add', title: 'Add Money Report' },
      { id: 'rep-comm', label: 'Commission Report', action: 'report', reportType: 'comm', title: 'Commission Report' },
      { id: 'rep-rupay', label: 'Rupay UPI Load Report', action: 'report', reportType: 'rupay', title: 'Rupay UPI Load Report' },
    ],
  },
  {
    type: 'submenu',
    id: 'sub-statement',
    label: 'Account Statement',
    icon: 'statement',
    items: [
      { id: 'stmt-main-ledger', label: 'Main Ledger', action: 'statement', ledgerType: 'main', title: 'Main Ledger Statement' },
      { id: 'stmt-settle-ledger', label: 'Settlement Ledger', action: 'statement', ledgerType: 'settlement', title: 'Settlement Ledger Statement' },
    ],
  },
]

export const defaultBalances = [
  {
    id: 'main',
    label: 'MAIN BALANCE',
    accountId: '—',
    value: '₹0.00',
    primaryAction: 'Add Funds',
    serviceModal: 'Add Money',
    icon: 'wallet',
    cardClass: 'balance-card-main bal-card-1',
    iconBg: 'bg-white/12 border-white/20',
  },
  {
    id: 'settlement',
    label: 'SETTLEMENT BALANCE',
    accountId: '—',
    value: '₹0.00',
    primaryAction: 'Settle Now',
    serviceModal: 'Payout',
    icon: 'bank',
    cardClass: 'balance-card-settlement bal-card-2',
    iconBg: 'bg-white/14 border-white/25',
  },
  {
    id: 'upi',
    label: 'UPI BALANCE',
    accountId: '—',
    value: '₹0.00',
    assured: true,
    primaryAction: 'Load',
    serviceModal: 'Rupay UPI Load',
    icon: 'phone',
    cardClass: 'balance-card-upi bal-card-3',
    iconBg: 'bg-white/15 border-white/25',
  },
]

export const defaultStats = []

export const defaultCommissionData = {
  metrics: [],
  slabs: [],
}

export const defaultTransactions = []
export const services = [
  {
    id: 'payout',
    name: 'Payout',
    portalCode: 'upipayout',
    description: 'Direct bank & IMPS disbursements to any beneficiary',
    actionName: 'Send Money',
    category: 'Disbursement',
    icon: 'pay',
    color: '#14213f',
  },
  {
    id: 'upi-payout',
    name: 'UPI Payout',
    portalCode: 'upipayout',
    description: 'Instant Scan & Pay transfers directly to any UPI ID',
    actionName: 'Pay via UPI',
    category: 'Disbursement',
    icon: 'pay',
    color: '#243c88',
  },
  {
    id: 'add-money',
    name: 'Add Money',
    portalCode: 'addmoney',
    description: 'Load your operating wallet instantly via UPI or Netbanking',
    actionName: 'Top-up Wallet',
    category: 'Wallet Load',
    icon: 'plus',
    color: '#e5562f',
  },
  {
    id: 'rupay-upi-load',
    name: 'Rupay UPI Load Request',
    portalCode: 'rupayqr',
    description: 'Scan Admin QR, pay via UPI, and upload slip for approval',
    actionName: 'Load via QR',
    category: 'Wallet Load',
    icon: 'phone',
    color: '#2E489E',
  },
  {
    id: 'bbps',
    name: 'BBPS',
    portalCode: 'nixafinbbps',
    description: 'Credit card bill fetch and instant BBPS bill payments',
    actionName: 'Pay Bills',
    category: 'Bharat Connect',
    icon: 'bolt',
    color: '#3b56a9',
  },
  {
    id: 'offline-credit-card',
    name: 'Offline Credit Card',
    portalCode: 'creditcard',
    description: 'Clear credit card dues with verified bank settlement',
    actionName: 'Pay Credit Card',
    category: 'Card Dues',
    icon: 'card',
    color: '#6f86c9',
  },
]
