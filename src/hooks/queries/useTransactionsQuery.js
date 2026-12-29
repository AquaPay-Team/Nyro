import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { transactionService } from '../../services/transactions/transactionService'
import { walletService } from '../../services/wallet/walletService'

export const TRANSACTION_QUERY_KEYS = Object.freeze({
  all: ['transactions'],
  list: (filters) => ['transactions', 'list', filters],
  balances: ['wallet', 'balances'],
  metrics: ['wallet', 'metrics'],
  volumeChart: ['transactions', 'volume-chart', 'recent'],
  reports: (reportType) => ['transactions', 'reports', reportType],
  statements: (ledgerType) => ['transactions', 'statements', ledgerType],
})

export function useTransactionsQuery(filters = { status: 'All', search: '' }, enabled = true) {
  return useQuery({
    queryKey: TRANSACTION_QUERY_KEYS.list(filters),
    queryFn: () => transactionService.list(filters),
    enabled,
  })
}

export function useCreateTransactionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => transactionService.create(payload),
    onSuccess: (createdTx) => {
      queryClient.setQueriesData(
        { queryKey: ['transactions', 'list'] },
        (oldData) => {
          if (!oldData?.items || !createdTx) return oldData
          return {
            ...oldData,
            items: [createdTx, ...oldData.items],
            total: (oldData.total || oldData.items.length) + 1,
          }
        }
      )
      queryClient.invalidateQueries({ queryKey: TRANSACTION_QUERY_KEYS.balances })
      queryClient.invalidateQueries({ queryKey: TRANSACTION_QUERY_KEYS.volumeChart })
    },
  })
}

export function useBalancesQuery(enabled = true) {
  return useQuery({
    queryKey: TRANSACTION_QUERY_KEYS.balances,
    queryFn: () => walletService.getBalances(),
    enabled,
  })
}

export function useMetricsQuery(enabled = true) {
  return useQuery({
    queryKey: TRANSACTION_QUERY_KEYS.metrics,
    queryFn: () => walletService.getMetrics(),
    enabled,
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
  })
}

/**
 * FAST single-fetch hook: loads recent successful statements ONCE (limit: 50)
 * and caches for 10 minutes so switching 7D / 30D / 90D / 1Y is instant (0ms).
 * Keeping limit at 50 avoids downloading 200 heavy nested user objects on every load.
 */
export function useVolumeChartQuery(_period = '30 Days', enabled = true) {
  return useQuery({
    queryKey: TRANSACTION_QUERY_KEYS.volumeChart,
    queryFn: () =>
      transactionService.listStatements({
        ledgerType: 'main',
        page: 1,
        limit: 50,
        status: 'success',
      }),
    enabled,
    staleTime: 10 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
  })
}

export function useTransactionReportsQuery(reportType = 'all', enabled = true) {
  return useQuery({
    queryKey: TRANSACTION_QUERY_KEYS.reports(reportType),
    queryFn: () => transactionService.listReports({ reportType }),
    enabled,
  })
}

export function useAccountStatementQuery(ledgerType = 'main', enabled = true) {
  return useQuery({
    queryKey: TRANSACTION_QUERY_KEYS.statements(ledgerType),
    queryFn: () => transactionService.listStatements({ ledgerType }),
    enabled,
  })
}