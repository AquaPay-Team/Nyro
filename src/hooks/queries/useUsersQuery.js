import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { userService } from '../../services/users/userService'

export const USER_QUERY_KEYS = Object.freeze({
  descendantRoles: (role) => ['users', 'descendantRoles', role],
  directory: (filters) => ['users', 'directory', filters],
  paginated: (filters) => ['users', 'paginated', filters],
  detail: (id) => ['users', 'detail', String(id)],
})

export function useDescendantRolesQuery(actorRole, enabled = true) {
  return useQuery({
    queryKey: USER_QUERY_KEYS.descendantRoles(actorRole),
    queryFn: () => userService.fetchBackendDescendantRoles(actorRole),
    enabled: Boolean(actorRole && enabled),
  })
}

export function useUsers(filters = {}, enabled = true) {
  return useQuery({
    queryKey: USER_QUERY_KEYS.paginated(filters),
    queryFn: () => userService.listUsersPaginated(filters),
    enabled,
  })
}

export function useUsersQuery(filters = {}, enabled = true) {
  return useQuery({
    queryKey: USER_QUERY_KEYS.directory(filters),
    queryFn: () => userService.listUsers(filters),
    enabled,
  })
}

export function useUserDetailQuery(userId) {
  return useQuery({
    queryKey: USER_QUERY_KEYS.detail(userId),
    queryFn: () => userService.getUserById(userId),
    enabled: Boolean(userId),
  })
}

export function useCreateUserMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => userService.createUser(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
  })
}

export function useReviewKycMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => userService.reviewKyc(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users', 'directory'] })
      if (variables?.userId) {
        queryClient.invalidateQueries({ queryKey: USER_QUERY_KEYS.detail(variables.userId) })
      }
    },
  })
}

export function useSubmitKycMutation() {
  return useMutation({
    mutationFn: (payload) => userService.submitKycOnboarding(payload),
  })
}
