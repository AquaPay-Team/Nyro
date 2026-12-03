import { Check, MapPin, Phone, ShieldCheck, Store } from 'lucide-react'
import { getRoleMeta } from '../../../../constants/roles'
import { KYC_STATUSES, normalizeKycStatus } from '../../../../constants/kycStatus'

/**
 * Left Passport Summary Card matching Nyro's ProfilePage ProfileSummary visual hierarchy.
 */
export default function UserProfileHeader({
  profile,
  kycData,
  admin,
  onViewVerifyKyc,
}) {
  const roleMeta = getRoleMeta(profile)
  const rawKycStatus =
    kycData?.status || profile?.kyc_status || profile?.kycStatus || KYC_STATUSES.NOT_SUBMITTED
  const kycStatus = normalizeKycStatus(rawKycStatus)

  const isApproved =
    kycStatus === KYC_STATUSES.APPROVED ||
    kycStatus === KYC_STATUSES.VERIFIED ||
    kycStatus === KYC_STATUSES.COMPLETED
  const isRejected = kycStatus === KYC_STATUSES.REJECTED

  const formatStatusLabel = (st) => {
    if (
      st === KYC_STATUSES.APPROVED ||
      st === KYC_STATUSES.VERIFIED ||
      st === KYC_STATUSES.COMPLETED
    ) {
      return 'Approved'
    }
    if (st === KYC_STATUSES.REJECTED) return 'Rejected'
    return String(st || 'not_submitted')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
  }

  const kycToneClass = isApproved
    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
    : isRejected
      ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25'
      : 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25'

  const accountActive = String(profile?.status || 'active').toLowerCase() === 'active'
  const avatarInitial = (profile?.name || 'U').trim().charAt(0).toUpperCase()
  const fullAddress =
    [profile?.address || profile?.street, profile?.city, profile?.state]
      .filter(Boolean)
      .join(', ') + (profile?.pincode ? ` - ${profile.pincode}` : '') || 'No registered address'

  const kycPercent = isApproved ? 100 : kycData?.aadhaar_masked || kycData?.pan_masked ? 65 : 25

  return (
    <aside className="self-start overflow-hidden rounded-2xl border border-borderDefault bg-surface shadow-xs lg:sticky lg:top-6">
      {/* Banner matching ProfileSummary */}
      <div
        className="h-20 bg-linear-to-r from-[#0F2A56] via-[#1B4B9C] to-[#2563EB]"
        aria-hidden="true"
      />

      <div className="px-5 pb-5">
        <div className="relative -mt-9 w-fit">
          <div className="w-[72px] h-[72px] rounded-2xl bg-brand text-white text-2xl font-bold flex items-center justify-center ring-4 ring-surface shadow-sm">
            {avatarInitial}
          </div>
          <span
            className={`absolute right-0 bottom-0 size-4 rounded-full ring-2 ring-surface ${
              accountActive ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
            title={accountActive ? 'Active' : 'Inactive'}
          />
        </div>

        <div className="mt-3 flex items-center gap-2">
          <h2 className="m-0 text-lg font-bold text-inkPrimary truncate">
            {profile?.name || 'User Profile'}
          </h2>
          {isApproved && (
            <span
              className="flex size-4 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white"
              title="KYC Verified"
            >
              <Check className="w-2.5 h-2.5" strokeWidth={3.5} />
            </span>
          )}
        </div>

        <div className="mt-0.5 truncate text-[13px] text-inkMuted" title={profile?.email}>
          {profile?.email || '—'}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand">
            {roleMeta.name}
          </span>
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase ${
              accountActive
                ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                : 'bg-subtle text-inkMuted'
            }`}
          >
            {profile?.status || 'active'}
          </span>
          {profile?.id && (
            <span className="font-mono text-[11px] text-inkMuted tabular-nums">
              ID #{profile.id}
            </span>
          )}
        </div>
      </div>

      {/* Business Entity Section */}
      <div className="border-t border-borderSubtle px-5 py-4">
        <h3 className="m-0 mb-3 text-xs font-semibold uppercase tracking-wider text-inkMuted">
          Business entity
        </h3>
        <div className="flex flex-col gap-3.5">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
              <Store className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-xs text-inkMuted">Store name</div>
              <div className="truncate text-sm font-semibold text-inkPrimary">
                {profile?.shopname || profile?.shop || '—'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
              <MapPin className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-xs text-inkMuted">Registered address</div>
              <div className="text-sm font-semibold text-inkPrimary">{fullAddress}</div>
            </div>
          </div>

          {(profile?.mobile || profile?.phone) && (
            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                <Phone className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-xs text-inkMuted">Contact number</div>
                <div className="text-sm font-semibold text-inkPrimary tabular-nums">
                  {profile.mobile || profile.phone}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* KYC & Compliance Section */}
      <div className="border-t border-borderSubtle px-5 py-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="m-0 text-xs font-semibold uppercase tracking-wider text-inkMuted">
            KYC &amp; compliance
          </h3>
          <span
            className={`px-2 py-0.5 rounded-full border text-[10.5px] font-semibold ${kycToneClass}`}
          >
            {formatStatusLabel(kycStatus)}
          </span>
        </div>

        <div className="h-1.5 overflow-hidden rounded-full bg-subtle" aria-hidden="true">
          <span
            className={`block h-full rounded-full ${
              isApproved ? 'bg-emerald-500' : isRejected ? 'bg-rose-500' : 'bg-brand'
            }`}
            style={{ width: `${kycPercent}%` }}
          />
        </div>

        <div className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-inkMuted">PAN</span>
            <span className="font-mono font-semibold text-inkPrimary">
              {kycData?.pan_masked || 'Not verified'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-inkMuted">Aadhaar</span>
            <span className="font-mono font-semibold text-inkPrimary tabular-nums">
              {kycData?.aadhaar_masked || 'Not verified'}
            </span>
          </div>
        </div>

        {admin && onViewVerifyKyc && (
          <button
            type="button"
            onClick={onViewVerifyKyc}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer shadow-xs btn-brand mt-1"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>View &amp; Verify KYC</span>
          </button>
        )}
      </div>
    </aside>
  )
}
