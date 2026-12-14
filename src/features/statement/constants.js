// All statement ledger entries are fetched dynamically from the backend API.
export const DEFAULT_MAIN_LEDGER_ENTRIES = []

export const DEFAULT_SETTLEMENT_LEDGER_ENTRIES = []

export const DEFAULT_STATEMENT = {
  id: 'stmt-main-ledger',
  label: 'Main Ledger',
  ledgerType: 'main',
  title: 'Main Wallet Ledger',
}

export const SETTLEMENT_TRANSACTION_TYPES = [
  'All Types',
  'T+1',
  'Instant',
  'Settlement Transferred',
  'Fund Transferred',
  'Fund Return',
]

export const STATUS_OPTIONS = [
  'All Statuses',
  'Success',
  'Pending',
  'Failed',
]
