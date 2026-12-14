import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { payoutService } from '../../services/payout/payoutService'

export const PAYOUT_QUERY_KEYS = Object.freeze({
  beneficiaries: (mobile) => ['payout', 'beneficiaries', mobile],
})

export function useBeneficiariesQuery(mobile, enabled = false) {
  return useQuery({
    queryKey: PAYOUT_QUERY_KEYS.beneficiaries(mobile),
    queryFn: () => payoutService.listBeneficiaries(mobile),
    enabled: Boolean(mobile && enabled),
  })
}

export function useLookupCustomerMutation() {
  return useMutation({
    mutationFn: (mobile) => payoutService.lookupCustomer(mobile),
  })
}

export function useVerifyCustomerKycMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (details) => payoutService.verifyCustomerKyc(details),
    onSuccess: (data, variables) => {
      if (variables?.mobile && data?.beneficiaries) {
        queryClient.setQueryData(PAYOUT_QUERY_KEYS.beneficiaries(variables.mobile), data.beneficiaries)
      }
    },
  })
}

export function useAddBeneficiaryMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => payoutService.addBeneficiary(payload),
    onSuccess: (created, variables) => {
      if (!variables?.mobile || !created) return
      queryClient.setQueryData(PAYOUT_QUERY_KEYS.beneficiaries(variables.mobile), (old = []) => [
        ...old,
        created,
      ])
    },
  })
}

export function useVerifyBeneficiaryMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => payoutService.verifyBeneficiary(payload),
    onSuccess: (_, variables) => {
      if (!variables?.mobile) return
      queryClient.setQueryData(PAYOUT_QUERY_KEYS.beneficiaries(variables.mobile), (old = []) =>
        old.map((item) => (item.id === variables.bankId ? { ...item, verified: true } : item))
      )
    },
  })
}
