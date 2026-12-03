import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  FileSearch,
  FileText,
  Loader2,
  RefreshCw,
  Shield,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import {
  approveAdminKyc,
  getAdminKycDocument,
  parseApiError,
  rejectAdminKyc,
} from '../../api/usersApi'

const formatTimestamp = (raw) => {
  if (!raw) return '—'
  const dt = new Date(raw)
  if (Number.isNaN(dt.getTime())) return String(raw)
  return dt.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

const formatStatusLabel = (status) =>
  String(status || 'pending')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())

const isActionableKycStatus = (status) => {
  const norm = String(status || '').toLowerCase()
  return norm === 'submitted' || norm === 'under_review' || norm === 'pending_review'
}

/**
 * Tab 4 (Admin only): Full KYC Dossier, Identity Verifications, Bank Details,
 * Uploaded Compliance Documents, Merchant Agreement History, and Admin Review Decision.
 */
export default function KycUploadTab({
  kycData,
  isLoading,
  error,
  onRetry,
  onDecisionComplete,
}) {
  const queryClient = useQueryClient()
  const [rejectReason, setRejectReason] = useState('')
  const [isRejectExpanded, setIsRejectExpanded] = useState(false)
  const [isDeciding, setIsDeciding] = useState(false)
  const [openingAssetId, setOpeningAssetId] = useState(null)

  if (isLoading) {
    return (
      <div className="py-10 flex items-center justify-center gap-2 text-xs text-inkMuted">
        <Loader2 className="w-4 h-4 animate-spin text-brand" />
        <span>Loading KYC dossier...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-6 text-center space-y-3">
        <AlertCircle className="w-6 h-6 text-rose-500 mx-auto" />
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-borderDefault bg-surface text-xs font-semibold text-inkPrimary cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      </div>
    )
  }

  if (!kycData) {
    return (
      <div className="rounded-xl border border-borderDefault bg-subtle/50 p-8 text-center space-y-2">
        <FileSearch className="w-7 h-7 text-inkMuted mx-auto" />
        <h3 className="text-sm font-bold text-inkPrimary">No KYC Application Found</h3>
        <p className="text-xs text-inkMuted">
          This user has not submitted a KYC onboarding dossier yet.
        </p>
      </div>
    )
  }

  const caseId = kycData.case_id || kycData.id
  const aadhaarVerified =
    kycData.aadhaar_verified ??
    Boolean(kycData.aadhaar_masked && kycData.aadhaar_masked !== 'Not verified')
  const panVerified =
    kycData.pan_verified ??
    Boolean(kycData.pan_masked && kycData.pan_masked !== 'Not verified')
  const bankVerified =
    kycData.bank_verified ?? Boolean(kycData.bank_name && kycData.bank_name !== '—')

  const actionable = isActionableKycStatus(kycData.status)
  const agreement = kycData.agreement || {
    code: 'NYRO_AGENT_AGREEMENT',
    version: 'v1.0',
    accepted_at: kycData.submitted_at || '',
  }

  const handleViewDocument = async (assetId) => {
    const tab = window.open('about:blank', '_blank')
    if (tab) {
      tab.opener = null
    }

    setOpeningAssetId(assetId)
    try {
      const result = await getAdminKycDocument(caseId, assetId)
      const docUrl = result?.documentUrl || ''
      if (!docUrl.startsWith('https://')) {
        throw new Error('Document URL failed HTTPS security validation.')
      }
      if (tab) {
        tab.location.replace(docUrl)
      }
    } catch (err) {
      if (tab) {
        tab.close()
      }
      const { message } = parseApiError(err, 'Unable to open secure KYC document.')
      toast.error(message)
    } finally {
      setOpeningAssetId(null)
    }
  }

  const resetDecisionAndRefresh = async () => {
    setRejectReason('')
    setIsRejectExpanded(false)
    await onDecisionComplete?.()
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['users'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-kyc'] }),
    ])
  }

  const handleApprove = async () => {
    setIsDeciding(true)
    try {
      await approveAdminKyc(caseId)
      toast.success('KYC application approved.')
      await resetDecisionAndRefresh()
    } catch (err) {
      const { message } = parseApiError(err, 'Failed to approve KYC application.')
      toast.error(message)
    } finally {
      setIsDeciding(false)
    }
  }

  const handleRejectSubmit = async (e) => {
    e.preventDefault()
    const trimmedReason = rejectReason.trim()
    if (trimmedReason.length < 1 || trimmedReason.length > 500) {
      toast.error('Rejection reason must be between 1 and 500 characters.')
      return
    }
    setIsDeciding(true)
    try {
      await rejectAdminKyc(caseId, trimmedReason)
      toast.success('KYC application rejected.')
      await resetDecisionAndRefresh()
    } catch (err) {
      const { message } = parseApiError(err, 'Failed to reject KYC application.')
      toast.error(message)
    } finally {
      setIsDeciding(false)
    }
  }

  const statusPill = (verified) => (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
        verified
          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
          : 'bg-subtle text-inkMuted border-borderDefault'
      }`}
    >
      {verified ? 'Verified' : 'Pending'}
    </span>
  )

  return (
    <div className="space-y-4">
      {/* Row 1: Identity Verifications + Bank Account Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Identity Verifications Card */}
        <div className="rounded-2xl border border-borderDefault bg-surface p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-borderSubtle">
            <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
            <h3 className="text-[14px] font-bold text-inkPrimary m-0">
              Identity Verifications
            </h3>
          </div>

          <div className="divide-y divide-borderSubtle">
            <div className="pb-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-inkPrimary">Aadhaar</div>
                <div className="text-xs text-inkSecondary tabular-nums mt-0.5">
                  {kycData.aadhaar_masked || 'Not verified'}
                </div>
                {kycData.aadhaar_name && (
                  <div className="text-[11px] text-inkMuted mt-0.5">
                    Name: {kycData.aadhaar_name}
                  </div>
                )}
              </div>
              {statusPill(aadhaarVerified)}
            </div>

            <div className="pt-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-inkPrimary">Pan</div>
                <div className="text-xs text-inkSecondary font-mono mt-0.5">
                  {kycData.pan_masked || 'Not verified'}
                </div>
                {kycData.pan_name && (
                  <div className="text-[11px] text-inkMuted mt-0.5">
                    Name: {kycData.pan_name}
                  </div>
                )}
              </div>
              {statusPill(panVerified)}
            </div>
          </div>
        </div>

        {/* Bank Account Details Card */}
        <div className="rounded-2xl border border-borderDefault bg-surface p-5 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 pb-3 border-b border-borderSubtle">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <h3 className="text-[14px] font-bold text-inkPrimary m-0">
                Bank Account Details
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 text-xs">
              <div>
                <div className="text-[11px] text-inkMuted">Account Holder</div>
                <div className="font-semibold text-inkPrimary mt-0.5">
                  {kycData.account_holder_name || '—'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-inkMuted">Bank Name</div>
                <div className="font-semibold text-inkPrimary mt-0.5">
                  {kycData.bank_name || '—'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-inkMuted">Account Number</div>
                <div className="font-semibold text-inkPrimary tabular-nums mt-0.5">
                  {kycData.account_masked || '—'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-inkMuted">IFSC Code</div>
                <div className="font-semibold text-inkPrimary font-mono mt-0.5">
                  {kycData.ifsc || '—'}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 mt-3 border-t border-borderSubtle flex items-center justify-between text-xs">
            <span className="text-inkMuted">Verification</span>
            {statusPill(bankVerified)}
          </div>
        </div>
      </div>

      {kycData.rejection_reason && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
          <strong className="block mb-0.5">Previous Rejection Reason:</strong>
          <span>{kycData.rejection_reason}</span>
        </div>
      )}

      {/* Row 2: Uploaded Compliance Documents */}
      <div className="rounded-2xl border border-borderDefault bg-surface p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-borderSubtle">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-brand shrink-0" />
            <h3 className="text-[14px] font-bold text-inkPrimary m-0">
              Uploaded Compliance Documents
            </h3>
          </div>
          <span className="text-[11px] text-inkMuted font-mono">Case {caseId}</span>
        </div>

        {(kycData.assets || []).length === 0 ? (
          <p className="text-xs text-inkMuted py-2">No compliance documents uploaded yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(kycData.assets || []).map((asset) => (
              <div
                key={asset.id}
                className="rounded-xl border border-borderDefault bg-subtle/30 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-bold text-inkPrimary truncate">
                    {asset.label}
                  </div>
                  <div className="text-[11px] text-inkMuted mt-0.5">
                    {asset.uploaded_at
                      ? `Uploaded: ${formatTimestamp(asset.uploaded_at)}`
                      : `Status: ${asset.status || 'uploaded'}`}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={openingAssetId === asset.id}
                  onClick={() => handleViewDocument(asset.id)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-brand/40 bg-surface hover:bg-brand/5 text-xs font-semibold text-brand cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {openingAssetId === asset.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ExternalLink className="w-3.5 h-3.5" />
                  )}
                  <span>Open securely</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Row 3: Merchant Agreement History */}
      <div className="rounded-2xl border border-borderDefault bg-surface p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-borderSubtle">
          <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <h3 className="text-[14px] font-bold text-inkPrimary m-0">
            Merchant Agreement History
          </h3>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <div className="font-bold text-inkPrimary uppercase">{agreement.code}</div>
            <div className="text-[11px] text-inkMuted mt-0.5">
              Version: {agreement.version}
            </div>
          </div>
          <div className="text-inkMuted text-xs">
            {agreement.accepted_at
              ? `Accepted on ${formatTimestamp(agreement.accepted_at)}`
              : 'Acceptance pending'}
          </div>
        </div>
      </div>

      {/* Row 4: Admin Review Decision */}
      <div className="rounded-2xl border border-borderDefault bg-surface p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-borderSubtle">
          <Shield className="w-4 h-4 text-brand shrink-0" />
          <h3 className="text-[14px] font-bold text-inkPrimary m-0">Admin Review Decision</h3>
        </div>

        {actionable ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={isDeciding}
                onClick={handleApprove}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {isDeciding ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>Approve KYC</span>
              </button>

              <button
                type="button"
                disabled={isDeciding}
                onClick={() => setIsRejectExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Reject KYC</span>
              </button>
            </div>

            {isRejectExpanded && (
              <form onSubmit={handleRejectSubmit} className="space-y-3 max-w-lg pt-1">
                <div>
                  <label className="block text-xs font-semibold text-inkSecondary mb-1">
                    Rejection Reason (1–500 chars)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Describe why KYC verification was rejected..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-xs text-inkPrimary focus:outline-none focus:ring-2 focus:ring-rose-500/25"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={isDeciding}
                    className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    Submit Rejection
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsRejectExpanded(false)
                      setRejectReason('')
                    }}
                    className="px-3.5 py-2 rounded-lg border border-borderDefault bg-surface text-xs font-semibold text-inkPrimary cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-borderDefault bg-subtle/40 px-4 py-3 flex items-center gap-2.5 text-xs text-inkSecondary">
            <Calendar className="w-4 h-4 text-inkMuted shrink-0" />
            <span>
              This application is currently {formatStatusLabel(kycData.status)}. Only submitted or
              under-review applications can be approved or rejected.
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
