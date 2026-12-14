import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Copy, Eye, EyeOff, Loader2, RefreshCw, X } from 'lucide-react'
import { getRoleById, getRoleMeta } from '../../../constants/roles'
import { useCreateUserMutation } from '../../../hooks/queries/useUsersQuery'
import { parseApiError } from '../api/usersApi'
import { generateSecurePassword } from '../utils/passwordGenerator'
import AgentCredentialSuccess from './AgentCredentialSuccess'

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
]

const addAgentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .regex(/^[A-Za-z\s.'-]+$/, 'Name may contain letters, spaces, dots, apostrophes, or hyphens.'),
  mobile: z
    .string()
    .trim()
    .regex(/^\d{10}$/, 'Mobile must be a 10-digit number.'),
  email: z
    .string()
    .trim()
    .email('Enter a valid email address.')
    .transform((v) => v.toLowerCase()),
  roleSlug: z.string().min(1, 'Select a target role.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
  shopname: z.string().trim().optional(),
  address: z.string().trim().optional(),
  city: z.string().trim().optional(),
  state: z.string().trim().optional(),
  pincode: z
    .string()
    .trim()
    .refine((v) => !v || /^\d{6}$/.test(v), 'Pincode must be 6 digits.')
    .optional(),
})

/**
 * Modal to create a descendant partner/user with auto-generated password
 * and credential handoff screen.
 */
export default function AddAgentModal({
  isOpen,
  onClose,
  descendantRoles = [],
  defaultRoleId = '',
  onSuccessToast,
  drawer = false,
}) {
  const createUserMutation = useCreateUserMutation()
  const [showPassword, setShowPassword] = useState(true)
  const [copiedPassword, setCopiedPassword] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [createdCredentials, setCreatedCredentials] = useState(null)

  const defaultRoleSlug =
    (defaultRoleId && getRoleById(defaultRoleId)?.slug) ||
    descendantRoles[0]?.slug ||
    'RT'

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(addAgentSchema),
    defaultValues: {
      name: '',
      mobile: '',
      email: '',
      roleSlug: defaultRoleSlug,
      password: generateSecurePassword(12),
      shopname: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
    },
  })

  const passwordValue = watch('password')

  useEffect(() => {
    if (!isOpen) return
    setSubmitError('')
    setCreatedCredentials(null)
    setCopiedPassword(false)
    reset({
      name: '',
      mobile: '',
      email: '',
      roleSlug: defaultRoleSlug,
      password: generateSecurePassword(12),
      shopname: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
    })
  }, [isOpen, defaultRoleSlug, reset])

  if (!isOpen) return null

  const handleRegeneratePassword = () => {
    setValue('password', generateSecurePassword(12), { shouldValidate: true })
  }

  const handleCopyPassword = async () => {
    try {
      await navigator.clipboard.writeText(passwordValue || '')
      setCopiedPassword(true)
      setTimeout(() => setCopiedPassword(false), 1600)
    } catch {
      // Clipboard unavailable
    }
  }

  const onSubmit = async (values) => {
    setSubmitError('')
    const roleMeta = getRoleMeta(values.roleSlug)
    try {
      await createUserMutation.mutateAsync({
        name: values.name,
        mobile: values.mobile,
        email: values.email,
        roleId: roleMeta.id,
        password: values.password,
        ...(values.shopname ? { shopname: values.shopname } : {}),
        ...(values.address ? { address: values.address } : {}),
        ...(values.city ? { city: values.city } : {}),
        ...(values.state ? { state: values.state } : {}),
        ...(values.pincode ? { pincode: values.pincode } : {}),
      })

      setCreatedCredentials({
        name: values.name,
        email: values.email,
        mobile: values.mobile,
        roleSlug: roleMeta.slug,
        password: values.password,
      })
      onSuccessToast?.(`Created ${roleMeta.name} (${values.name})`)
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to create user. Please review the inputs.')
      setSubmitError(parsed.message)
    }
  }

  const fieldClass =
    'w-full px-3.5 py-2 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand'

  return (
    <div
      className={
        drawer
          ? 'fixed inset-0 z-50 flex justify-end bg-[#0F1E3D]/60 backdrop-blur-[2px]'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-[2px] p-4'
      }
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-agent-modal-title"
        onClick={(e) => e.stopPropagation()}
        className={
          drawer
            ? 'bg-surface border-l border-borderDefault max-w-md w-full h-full p-6 shadow-2xl space-y-4 overflow-y-auto'
            : 'bg-surface border border-borderDefault rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto'
        }
      >
        <div className="flex items-center justify-between pb-3 border-b border-borderSubtle">
          <div>
            <h3 id="add-agent-modal-title" className="text-[16px] font-bold text-inkPrimary">
              {createdCredentials ? 'Partner Credentials' : 'Create Downline User'}
            </h3>
            <p className="text-[11.5px] text-inkMuted mt-0.5">
              {createdCredentials
                ? 'Hand off initial access credentials securely.'
                : 'Onboard a new user within your permitted downline hierarchy.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-inkMuted hover:text-inkPrimary hover:bg-subtle cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {createdCredentials ? (
          <AgentCredentialSuccess credentials={createdCredentials} onDone={onClose} />
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-inkSecondary mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  placeholder="Aarav Mehta"
                  {...register('name')}
                  className={fieldClass}
                />
                {errors.name && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-inkSecondary mb-1">
                  10-Digit Mobile *
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  placeholder="9876543210"
                  {...register('mobile')}
                  className={`${fieldClass} tabular-nums`}
                />
                {errors.mobile && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.mobile.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-inkSecondary mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  placeholder="partner@nyro.in"
                  {...register('email')}
                  className={fieldClass}
                />
                {errors.email && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-inkSecondary mb-1">
                  Permitted Role *
                </label>
                <select {...register('roleSlug')} className={fieldClass}>
                  {descendantRoles.map((r) => (
                    <option key={r.id} value={r.slug}>
                      {r.name} ({r.slug})
                    </option>
                  ))}
                </select>
                {errors.roleSlug && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.roleSlug.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-inkSecondary mb-1">
                Initial Password *
              </label>
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    {...register('password')}
                    className={`${fieldClass} pr-9 font-mono`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-inkMuted hover:text-inkPrimary cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleRegeneratePassword}
                  title="Regenerate 12-character password"
                  aria-label="Regenerate password"
                  className="p-2.5 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-inkPrimary cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={handleCopyPassword}
                  title="Copy password"
                  aria-label="Copy password"
                  className="p-2.5 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-inkPrimary cursor-pointer"
                >
                  {copiedPassword ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.password.message}</p>
              )}
            </div>

            {/* Optional Business / Address Details */}
            <div className="pt-2 border-t border-borderSubtle space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
                Optional Business &amp; Location
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Shop / Business Name"
                  {...register('shopname')}
                  className={fieldClass}
                />
                <input
                  type="text"
                  placeholder="Street Address"
                  {...register('address')}
                  className={fieldClass}
                />
                <input
                  type="text"
                  placeholder="City"
                  {...register('city')}
                  className={fieldClass}
                />
                <select
                  aria-label="State"
                  {...register('state')}
                  className={fieldClass}
                >
                  <option value="">Select State</option>
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="Pincode (6 digits)"
                    {...register('pincode')}
                    className={`${fieldClass} tabular-nums`}
                  />
                  {errors.pincode && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors.pincode.message}</p>
                  )}
                </div>
              </div>
            </div>

            {submitError && (
              <p className="text-xs font-medium text-rose-600">{submitError}</p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-borderDefault bg-surface text-xs font-semibold text-inkPrimary cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || createUserMutation.isPending}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer btn-brand disabled:opacity-60"
              >
                {(isSubmitting || createUserMutation.isPending) && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>Create User</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
