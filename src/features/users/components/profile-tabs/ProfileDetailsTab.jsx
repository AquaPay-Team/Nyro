import { useState, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { Loader2, Lock, Save } from 'lucide-react'
import { parseApiError, updateBackendUser } from '../../api/usersApi'

const buildForm = (profile = {}) => ({
  name: profile?.name || '',
  email: profile?.email || '',
  mobile: profile?.mobile || profile?.phone || '',
  shopname: profile?.shopname || profile?.shop || '',
  address: profile?.address || profile?.street || '',
  city: profile?.city || '',
  state: profile?.state || '',
  pincode: profile?.pincode || '',
  status: profile?.status || 'active',
  dob: profile?.dob || '',
})

const SectionHeading = ({ children }) => (
  <h3 className="col-span-full m-0 border-b border-borderSubtle pb-2 text-sm font-semibold text-inkPrimary">
    {children}
  </h3>
)

/**
 * Tab 1: Profile Details (Editable by Admin via PATCH /users/:id; read-only for normal users).
 * Styled cleanly to match Nyro's ProfilePage GeneralTab sections inside the tabbed surface card.
 */
export default function ProfileDetailsTab({
  userId,
  profile,
  kycData,
  admin,
  onSaved,
}) {
  const [form, setForm] = useState(() => buildForm(profile))
  const [isSaving, setIsSaving] = useState(false)
  const prevProfileRef = useRef(profile)

  useEffect(() => {
    if (prevProfileRef.current === profile) return
    prevProfileRef.current = profile
    setForm(buildForm(profile))
  }, [profile])

  const effectiveUserId = userId || profile?.id

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!admin) return

    setIsSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        mobile: form.mobile.trim(),
        shopname: form.shopname.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        status: form.status,
      }
      if (form.email.trim() !== (profile?.email || '').trim()) {
        payload.email = form.email.trim()
      }

      await updateBackendUser(effectiveUserId, payload)
      toast.success('Profile updated successfully.')
      await onSaved?.()
    } catch (err) {
      const { message } = parseApiError(err, 'Failed to update profile details.')
      toast.error(message)
    } finally {
      setIsSaving(false)
    }
  }

  const inputClass =
    'w-full h-11 px-3.5 rounded-lg border border-borderDefault bg-surface text-sm text-inkPrimary focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand disabled:bg-subtle/60 disabled:text-inkMuted disabled:cursor-not-allowed transition-colors'

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {!admin && (
        <div className="flex items-start gap-2.5 rounded-xl bg-brand/8 border border-brand/20 px-4 py-3 text-xs text-brand">
          <Lock className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Verified merchant profile fields are locked for compliance. Contact an Administrator to request modifications.
          </span>
        </div>
      )}

      {/* Personal details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">
        <SectionHeading>Personal details</SectionHeading>

        <div>
          <label className="block text-[13px] font-medium text-inkPrimary mb-1.5">
            Full Name
          </label>
          <input
            type="text"
            disabled={!admin}
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-[13px] font-medium text-inkPrimary mb-1.5">
            Email Address
          </label>
          <input
            type="email"
            disabled={!admin}
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-[13px] font-medium text-inkPrimary mb-1.5">
            Mobile Number
          </label>
          <input
            type="tel"
            disabled={!admin}
            value={form.mobile}
            onChange={(e) => setForm((p) => ({ ...p, mobile: e.target.value }))}
            className={`${inputClass} tabular-nums`}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[13px] font-medium text-inkPrimary mb-1.5">
              Date of Birth
            </label>
            <input
              type="date"
              disabled={!admin}
              value={form.dob}
              onChange={(e) => setForm((p) => ({ ...p, dob: e.target.value }))}
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-inkPrimary mb-1.5">
              Account Status
            </label>
            <select
              disabled={!admin}
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              className={inputClass}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Business details */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-x-5 gap-y-4">
        <SectionHeading>Business details</SectionHeading>

        <div className="md:col-span-3">
          <label className="block text-[13px] font-medium text-inkPrimary mb-1.5">
            Shop / Business Name
          </label>
          <input
            type="text"
            disabled={!admin}
            value={form.shopname}
            onChange={(e) => setForm((p) => ({ ...p, shopname: e.target.value }))}
            className={inputClass}
          />
        </div>

        <div className="md:col-span-3">
          <label className="block text-[13px] font-medium text-inkPrimary mb-1.5">
            Address
          </label>
          <input
            type="text"
            disabled={!admin}
            value={form.address}
            onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
            className={inputClass}
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-[13px] font-medium text-inkPrimary mb-1.5">
            City
          </label>
          <input
            type="text"
            disabled={!admin}
            value={form.city}
            onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
            className={inputClass}
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-[13px] font-medium text-inkPrimary mb-1.5">
            State
          </label>
          <input
            type="text"
            disabled={!admin}
            value={form.state}
            onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
            className={inputClass}
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-[13px] font-medium text-inkPrimary mb-1.5">
            Pincode
          </label>
          <input
            type="text"
            maxLength={6}
            disabled={!admin}
            value={form.pincode}
            onChange={(e) => setForm((p) => ({ ...p, pincode: e.target.value.replace(/\D/g, '') }))}
            className={`${inputClass} tabular-nums`}
          />
        </div>
      </div>

      {/* Identity (KYC verified) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">
        <SectionHeading>Identity (KYC verified)</SectionHeading>

        <div className="rounded-xl bg-subtle/60 border border-borderDefault px-4 py-3">
          <span className="block text-[11px] font-medium text-inkMuted">
            Verified Aadhaar (Masked)
          </span>
          <span className="block text-sm font-semibold text-inkPrimary mt-0.5 tabular-nums">
            {kycData?.aadhaar_masked || 'Not verified'}
          </span>
        </div>

        <div className="rounded-xl bg-subtle/60 border border-borderDefault px-4 py-3">
          <span className="block text-[11px] font-medium text-inkMuted">
            Verified PAN (Masked)
          </span>
          <span className="block text-sm font-semibold text-inkPrimary mt-0.5 font-mono">
            {kycData?.pan_masked || 'Not verified'}
          </span>
        </div>
      </div>

      {admin && (
        <div className="flex justify-end pt-4 border-t border-borderSubtle">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-60 btn-brand"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      )}
    </form>
  )
}
