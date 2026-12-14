import { ArrowRight, CheckCircle2, Clock, RefreshCw } from 'lucide-react'
import { isKycApproved } from '../model/kycStatus'
import { resolveActualPersonName } from '../utils/consentScripts'

/**
 * Submitted / Under Review KYC view displaying complete submitted summary,
 * reference ID, pending-admin-approval notice, and status refresh check.
 * Dashboard access unlocks only after Admin approves the KYC dossier.
 */
export default function KycSuccessView({
  referenceId,
  status,
  formData = {},
  isRefreshing,
  onCheckStatus,
  onProceedToDashboard,
}) {
  const approved = isKycApproved(status)

  const summaryItems = [
    {
      label: 'Verified Name',
      value: resolveActualPersonName(formData.aadhaarVerifiedName, formData.fullName) || '—',
    },
    {
      label: 'Mobile & Email',
      value:
        formData.phone || formData.email
          ? `${formData.phone ? `+91 ${formData.phone}` : '—'} · ${formData.email || '—'}`
          : '—',
    },
    {
      label: 'Aadhaar Verification',
      value: formData.aadhaarMasked
        ? `Verified (${formData.aadhaarMasked})`
        : formData.aadhaarVerified
          ? 'Verified via DigiLocker'
          : 'Submitted',
    },
    {
      label: 'PAN Verification',
      value: formData.panMasked
        ? `${formData.panMasked}${formData.panVerifiedName ? ` · ${formData.panVerifiedName}` : ''}`
        : 'Submitted',
    },
    {
      label: 'Settlement Bank',
      value: formData.bankName
        ? `${formData.bankName}${formData.ifscCode ? ` (${formData.ifscCode})` : ''}`
        : 'Submitted',
    },
    {
      label: 'Shop Address',
      value: formData.shopAddress || 'Submitted',
    },
  ]

  return (
    <div
      className="rounded-2xl border p-6 sm:p-9 max-w-3xl mx-auto space-y-6 shadow-xs"
      style={{
        backgroundColor: 'var(--nyro-surface)',
        borderColor: 'var(--nyro-border)',
      }}
    >
      <div className="text-center space-y-3">
        <div
          className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center text-white shadow-sm"
          style={{
            backgroundColor: approved ? 'var(--nyro-success)' : 'var(--nyro-primary)',
          }}
        >
          {approved ? <CheckCircle2 className="w-8 h-8" /> : <Clock className="w-8 h-8" />}
        </div>

        <h2 className="text-xl sm:text-2xl font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
          {approved ? 'KYC Verification Approved' : 'KYC Verification Pending Admin Approval'}
        </h2>

        <p className="text-xs sm:text-sm max-w-lg mx-auto" style={{ color: 'var(--nyro-text-muted)' }}>
          {approved ? (
            'Your KYC dossier has been approved by compliance. Your partner dashboard is now unlocked.'
          ) : (
            <>
              Your KYC application status is currently{' '}
              <strong className="uppercase" style={{ color: 'var(--nyro-accent)' }}>
                {String(status || 'submitted').replace('_', ' ')}
              </strong>
              . Your verification is pending review — once an Admin approves your KYC, you will be able to access the dashboard.
            </>
          )}
        </p>

        {referenceId && (
          <div
            className="inline-block rounded-xl border px-4 py-2 text-xs font-mono"
            style={{
              backgroundColor: 'var(--nyro-elevated)',
              borderColor: 'var(--nyro-border)',
              color: 'var(--nyro-text-primary)',
            }}
          >
            Reference ID: <strong>{referenceId}</strong>
          </div>
        )}
      </div>

      {/* Submitted Dossier Summary */}
      <div
        className="rounded-xl border p-4 sm:p-5 space-y-3"
        style={{
          backgroundColor: 'var(--nyro-elevated)',
          borderColor: 'var(--nyro-border)',
        }}
      >
        <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--nyro-text-muted)' }}>
          Submitted Verification Summary
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {summaryItems.map((item) => (
            <div key={item.label} className="space-y-0.5">
              <div className="text-[11px]" style={{ color: 'var(--nyro-text-muted)' }}>
                {item.label}
              </div>
              <div className="font-semibold truncate" style={{ color: 'var(--nyro-text-primary)' }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <button
          type="button"
          disabled={isRefreshing}
          onClick={onCheckStatus}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-50"
          style={{
            borderColor: 'var(--nyro-border)',
            backgroundColor: 'var(--nyro-elevated)',
            color: 'var(--nyro-text-primary)',
          }}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>{isRefreshing ? 'Checking...' : 'Check Approval Status'}</span>
        </button>

        {approved && (
          <button
            type="button"
            onClick={onProceedToDashboard}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--nyro-primary)' }}
          >
            <span>Proceed to Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  )
}
