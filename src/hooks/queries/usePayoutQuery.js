import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { payoutService } from '../../services/payout/payoutService'
import { TRANSACTION_QUERY_KEYS } from './useTransactionsQuery'

export const PAYOUT_QUERY_KEYS = Object.freeze({
  banks: ['payout', 'banks'],
  beneficiaries: (mobile) => ['payout', 'beneficiaries', mobile],
})

export function useBanksQuery(enabled = true) {
  return useQuery({
    queryKey: PAYOUT_QUERY_KEYS.banks,
    queryFn: () => payoutService.listBanks(),
    enabled,
    staleTime: 1000 * 60 * 30,
  })
}

export function useBeneficiariesQuery(mobile, enabled = false) {
  return useQuery({
    queryKey: PAYOUT_QUERY_KEYS.beneficiaries(mobile),
    queryFn: () => payoutService.listBeneficiaries(mobile),
    enabled: Boolean(mobile && enabled),
    staleTime: 1000 * 30,
  })
}

export function useLookupCustomerMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (mobile) => payoutService.lookupCustomer(mobile),
    onSuccess: (data, mobile) => {
      if (mobile) {
        queryClient.setQueryData(
          PAYOUT_QUERY_KEYS.beneficiaries(mobile),
          data?.beneficiaries || []
        )
      }
    },
  })
}

export function useVerifyCustomerKycMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (details) => payoutService.verifyCustomerKyc(details),
    onSuccess: (data, variables) => {
      if (variables?.mobile) {
        queryClient.setQueryData(
          PAYOUT_QUERY_KEYS.beneficiaries(variables.mobile),
          data?.beneficiaries || []
        )
      }
    },
  })
}

export function useAddBeneficiaryMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => payoutService.addBeneficiary(payload),
    onSuccess: (updatedList, variables) => {
      if (!variables?.mobile) return
      queryClient.setQueryData(
        PAYOUT_QUERY_KEYS.beneficiaries(variables.mobile),
        Array.isArray(updatedList) ? updatedList : []
      )
    },
  })
}

export function useVerifyBeneficiaryMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => payoutService.verifyBeneficiary(payload),
    onSuccess: (result, variables) => {
      if (!variables?.mobile) return
      queryClient.setQueryData(
        PAYOUT_QUERY_KEYS.beneficiaries(variables.mobile),
        Array.isArray(result?.beneficiaries) ? result.beneficiaries : []
      )
    },
  })
}

export function useInitiatePayoutMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => payoutService.initiatePayout(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TRANSACTION_QUERY_KEYS.balances })
      queryClient.invalidateQueries({ queryKey: ['transactions', 'list'] })
    },
  })
}