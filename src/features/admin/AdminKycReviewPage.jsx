import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Eye, Loader2, ShieldCheck, UserCheck, X } from 'lucide-react'
import { KYC_STATUSES } from '../../constants/kycStatus'
import { getRoleMeta } from '../../constants/roles'
import {
  approveAdminKyc,
  getAdminKycCaseById,
  listAdminKycApplications,
  parseApiError,
  rejectAdminKyc,
} from '../users/api/usersApi'
import { KycUploadTab } from '../users/components/profile-tabs'

/**
 * Admin KYC Verification Queue (/admin/kyc) powered by GET /admin/kyc & GET /admin/kyc/:caseId.
 */
export default function AdminKycReviewPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')

  const [inspectedCaseId, setInspectedCaseId] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [isDeciding, setIsDeciding] = useState(false)

  const {
    data: applications = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['admin-kyc', { status: statusFilter, search }],
    queryFn: () => listAdminKycApplications({ status: statusFilter, search }),
  })

  const {
    data: inspectedDossier,
    isLoading: isCaseLoading,
    error: caseError,
    refetch: refetchCase,
  } = useQuery({
    queryKey: ['admin-kyc', 'case', inspectedCaseId],
    queryFn: () => getAdminKycCaseById(inspectedCaseId),
    enabled: Boolean(inspectedCaseId),
  })

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-kyc'] }),
      queryClient.invalidateQueries({ queryKey: ['users'] }),
    ])
  }

  const handleQuickApprove = async (item) => {
    const caseId = item.case_id || item.id
    setIsDeciding(true)
    try {
      await approveAdminKyc(caseId)
      toast.success(`KYC approved for ${item.applicant_name || item.name || caseId}`)
      await invalidateAll()
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to approve KYC application.').message)
    } finally {
      setIsDeciding(false)
    }
  }

  const handleConfirmReject = async (e) => {
    e.preventDefault()
    if (!rejectTarget) return
    const trimmed = rejectReason.trim()
    if (trimmed.length < 1 || trimmed.length > 500) {
      toast.error('Rejection reason must be between 1 and 500 characters.')
      return
    }
    const caseId = rejectTarget.case_id || rejectTarget.id
    setIsDeciding(true)
    try {
      await rejectAdminKyc(caseId, trimmed)
      toast.success(`KYC rejected for ${rejectTarget.applicant_name || rejectTarget.name || caseId}`)
      setRejectTarget(null)
      setRejectReason('')
      await invalidateAll()
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to reject KYC application.').message)
    } finally {
      setIsDeciding(false)
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-inkPrimary tracking-tight">
            KYC Verification Queue
          </h1>
          <p className="text-[13px] text-inkMuted mt-0.5">
            Inspect submitted merchant KYC cases, verify documents securely, and approve or reject onboarding.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="px-3.5 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
        >
          Refresh Queue
        </button>
      </div>

      {/* Filters */}
      <div className="bg-surface border border-borderDefault rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter KYC status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary"
          >
            <option value="">All KYC Statuses</option>
            <option value={KYC_STATUSES.SUBMITTED}>Submitted</option>
            <option value={KYC_STATUSES.UNDER_REVIEW}>Under Review</option>
            <option value={KYC_STATUSES.APPROVED}>Approved</option>
            <option value={KYC_STATUSES.REJECTED}>Rejected</option>
          </select>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search applicant, case ID, email..."
          className="h-9 px-3.5 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary min-w-[240px]"
        />
      </div>

      {/* Queue Table */}
      <div className="bg-surface border border-borderDefault rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-subtle/70 border-b border-borderSubtle text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
                <th className="py-3 px-6">Case &amp; Applicant</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Shop / City</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderSubtle text-[12.5px]">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-inkMuted">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-brand" />
                      Loading KYC queue...
                    </span>
                  </td>
                </tr>
              ) : (
                applications.map((item) => {
                  const caseId = item.case_id || item.id
                  const userId = item.user_id || item.userId
                  const applicantName = item.applicant_name || item.name || `User #${userId}`
                  return (
                    <tr key={caseId} className="hover:bg-subtle/40 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="font-semibold text-inkPrimary">
                          {applicantName}{' '}
                          <span className="font-mono text-[11px] text-inkMuted">({caseId})</span>
                        </div>
                        <div className="text-[11.5px] text-inkMuted tabular-nums">
                          {item.email} · {item.phone}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-inkSecondary font-medium">
                        {getRoleMeta(item.role || item.role_id).name}
                      </td>
                      <td className="py-3.5 px-4 text-inkSecondary">
                        {item.shop || '—'} · {item.city || '—'}
                      </td>
                      <td className="py-3.5 px-4 font-semibold uppercase text-[11.5px]">
                        <span
                          className={
                            item.status === KYC_STATUSES.APPROVED
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : item.status === KYC_STATUSES.REJECTED
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-amber-600 dark:text-amber-400'
                          }
                        >
                          {String(item.status || 'pending').replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setInspectedCaseId(caseId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>

                        {userId && (
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/users/${userId}?tab=kyc`)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Profile</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isDeciding}
                          onClick={() => handleQuickApprove(item)}
                          className="px-3 py-1 rounded-md text-xs font-semibold bg-[#D1FAE5] text-[#047857] dark:bg-emerald-500/15 dark:text-emerald-300 cursor-pointer disabled:opacity-60"
                        >
                          Approve
                        </button>

                        <button
                          type="button"
                          disabled={isDeciding}
                          onClick={() => {
                            setRejectTarget(item)
                            setRejectReason('')
                          }}
                          className="px-3 py-1 rounded-md text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200/70 cursor-pointer disabled:opacity-60"
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
              {!isLoading && applications.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-inkMuted">
                    No KYC applications match the selected criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Case Inspection Dialog (Reuses KycUploadTab Secure Viewer + Approve/Reject) */}
      {inspectedCaseId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-[2px] p-4"
          onClick={() => setInspectedCaseId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="inspect-kyc-case-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border border-borderDefault rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-borderSubtle">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-brand" />
                <h3 id="inspect-kyc-case-title" className="text-[16px] font-bold text-inkPrimary">
                  Inspect KYC Case — {inspectedCaseId}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectedCaseId(null)}
                aria-label="Close case inspection"
                className="p-1.5 rounded-lg text-inkMuted hover:text-inkPrimary hover:bg-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <KycUploadTab
              kycData={inspectedDossier}
              isLoading={isCaseLoading}
              error={caseError ? parseApiError(caseError, 'Failed to load case dossier.').message : ''}
              onRetry={() => refetchCase()}
              onDecisionComplete={async () => {
                await invalidateAll()
                await refetchCase()
              }}
            />
          </div>
        </div>
      )}

      {/* Reject Reason Modal (1-500 chars) */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-[2px] p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-surface border border-borderDefault rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <h3 className="text-[16px] font-bold text-inkPrimary">
              Reject KYC — {rejectTarget.applicant_name || rejectTarget.name}
            </h3>
            <form onSubmit={handleConfirmReject} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-inkSecondary mb-1">
                  Rejection Reason (1–500 characters)
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  required
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Enter rejection reason visible to merchant..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="px-4 py-2 rounded-lg border border-borderDefault bg-surface text-xs font-semibold text-inkPrimary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDeciding}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  Confirm Reject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}
