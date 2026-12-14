// Transaction Report Filter Options & Dynamic Empty Initializer
export const DEFAULT_REPORT = {
  id: 'rep-all',
  label: 'All Transaction Report',
  reportType: 'all',
  title: 'All Transaction Report',
}

export const REPORT_TYPES = [
  { id: 'rep-all', label: 'All Transaction Report', reportType: 'all' },
  { id: 'rep-payout', label: 'Payout Report', reportType: 'payout' },
  { id: 'rep-rupay', label: 'Rupay UPI Load Report', reportType: 'rupay' },
  { id: 'rep-bbps', label: 'BBPS Report', reportType: 'bbps' },
  { id: 'rep-cc', label: 'Credit Card Report', reportType: 'cc' },
  { id: 'rep-add', label: 'Add Money Report', reportType: 'add' },
  { id: 'rep-comm', label: 'Commission Report', reportType: 'comm' },
]

export const RUPAY_STATUS_FILTER_OPTIONS = [
  'All',
  'Success',
  'Pending',
  'Failed',
  'Refunded',
]

export const ADD_MONEY_PRODUCT_OPTIONS = [
  'All Products',
]

export const PRODUCT_SERVICE_OPTIONS = [
  'All Products',
  'BBPS',
  'Credit Card',
  'Add Money',
  'Payout',
  'Rupay UPI Load',
  'CMS',
  'ABPS',
]

export const STATUS_FILTER_OPTIONS = [
  'All Statuses',
  'Success',
  'Pending',
  'Failed',
  'Refunded',
]

export const FILTER_REFERENCE_DETAILS_OPTIONS = [
  'All',
  'RECHARGE',
  'UPIPAYOUT',
  'BBPS',
  'CREDIT CARD',
  'FUNDREQUEST',
  'FUNDTRANSFER',
  'FUNDRETURN',
  'FUNDLOADWALLET',
  'PAYOUT',
]

export const FILTER_STATUS_OPTIONS = [
  'All',
  'SUCCESS',
  'PENDING',
  'FAILED',
  'REFUNDED',
]

export const FILTER_USER_DETAILS_OPTIONS = [
  'All',
]

// All transaction report entries are fetched dynamically from the backend API.
export const DEFAULT_TRANSACTION_REPORTS = []
