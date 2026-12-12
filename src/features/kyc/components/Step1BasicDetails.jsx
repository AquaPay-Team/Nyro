import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { Building2, Lock, Mail, MapPin, Phone, User } from 'lucide-react'
import { kycApi, parseApiError } from '../api/kycApi'

const BUSINESS_TYPES = [
  'Sole Proprietorship',
  'Private Limited Company',
  'Partnership / LLP',
]

const normalizeIndianMobile = (rawPhone) => {
  const compact = String(rawPhone || '')
    .trim()
    .replace(/[\s()-]/g, '')
  return compact.replace(/^(?:\+?91)(?=\d{10}$)/, '')
}

/**
 * Step 1 (Phase A): Basic Business & Contact Details Form.
 * Validates locally -> PUT /kyc/basic-details -> triggers OTP phase.
 */
export default function Step1BasicDetails({
  formData,
  onChange,
  onProceedToOtp,
  submitRef,
}) {
  const [fieldErrors, setFieldErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  const validate = () => {
    const errors = {}
    if (!formData.fullName || formData.fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.'
    }
    const normalizedPhone = normalizeIndianMobile(formData.phone)
    if (!/^\d{10}$/.test(normalizedPhone)) {
      errors.phone = 'Enter a valid 10-digit mobile number.'
    }
    if (!/^\S+@\S+\.\S+$/.test(String(formData.email || '').trim())) {
      errors.email = 'Enter a valid email address.'
    }
    if (!formData.shopAddress || formData.shopAddress.trim().length < 3) {
      errors.shopAddress = 'Shop address must be at least 3 characters.'
    }
    return errors
  }

  const handleSubmit = async (e) => {
    e?.preventDefault()
    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      return
    }

    setFieldErrors({})
    setIsSaving(true)
    try {
      const payload = {
        fullName: formData.fullName.trim(),
        phone: normalizeIndianMobile(formData.phone),
        email: formData.email.trim(),
        businessType: formData.businessType || 'Sole Proprietorship',
        shopAddress: formData.shopAddress.trim(),
      }
      await kycApi.saveBasicDetails(payload)
      onProceedToOtp?.(payload)
    } catch (err) {
      const parsed = parseApiError(err, 'Unable to save basic details.')
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setFieldErrors(parsed.fieldErrors)
      }
      toast.error(parsed.message)
    } finally {
      setIsSaving(false)
    }
  }

  useEffect(() => {
    if (submitRef) {
      submitRef.current = handleSubmit
    }
  })

  return (
    <form id="kyc-step-1-form" onSubmit={handleSubmit} className="space-y-5">
      <div className="border-b pb-3" style={{ borderColor: 'var(--nyro-border)' }}>
        <h2 className="text-base font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
          Step 1: Basic Merchant Details
        </h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--nyro-text-muted)' }}>
          Your registered name, mobile number, and email are fetched from backend and locked. Enter your business details below to receive OTP.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="kyc-fullName"
            className="flex items-center justify-between text-xs font-semibold mb-1.5"
            style={{ color: 'var(--nyro-text-primary)' }}
          >
            <span>Full Name</span>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-medium" style={{ color: 'var(--nyro-text-muted)' }}>
              <Lock className="w-3 h-3" />
              Locked
            </span>
          </label>
          <div className="relative">
            <User
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--nyro-text-muted)' }}
            />
            <input
              id="kyc-fullName"
              type="text"
              readOnly
              disabled
              value={formData.fullName || ''}
              placeholder="Fetched from account"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm opacity-80 cursor-not-allowed"
              style={{
                backgroundColor: 'var(--nyro-elevated)',
                borderColor: fieldErrors.fullName ? 'var(--nyro-danger)' : 'var(--nyro-border)',
                color: 'var(--nyro-text-primary)',
              }}
            />
          </div>
          {fieldErrors.fullName && (
            <p className="text-xs mt-1" style={{ color: 'var(--nyro-danger)' }}>
              {fieldErrors.fullName}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="kyc-phone"
            className="flex items-center justify-between text-xs font-semibold mb-1.5"
            style={{ color: 'var(--nyro-text-primary)' }}
          >
            <span>Mobile Number</span>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-medium" style={{ color: 'var(--nyro-text-muted)' }}>
              <Lock className="w-3 h-3" />
              Locked
            </span>
          </label>
          <div className="relative">
            <Phone
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--nyro-text-muted)' }}
            />
            <input
              id="kyc-phone"
              type="tel"
              readOnly
              disabled
              value={formData.phone || ''}
              placeholder="Fetched from account"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm tabular-nums opacity-80 cursor-not-allowed"
              style={{
                backgroundColor: 'var(--nyro-elevated)',
                borderColor: fieldErrors.phone ? 'var(--nyro-danger)' : 'var(--nyro-border)',
                color: 'var(--nyro-text-primary)',
              }}
            />
          </div>
          {fieldErrors.phone && (
            <p className="text-xs mt-1" style={{ color: 'var(--nyro-danger)' }}>
              {fieldErrors.phone}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="kyc-email"
            className="flex items-center justify-between text-xs font-semibold mb-1.5"
            style={{ color: 'var(--nyro-text-primary)' }}
          >
            <span>Email Address</span>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-medium" style={{ color: 'var(--nyro-text-muted)' }}>
              <Lock className="w-3 h-3" />
              Locked
            </span>
          </label>
          <div className="relative">
            <Mail
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--nyro-text-muted)' }}
            />
            <input
              id="kyc-email"
              type="email"
              readOnly
              disabled
              value={formData.email || ''}
              placeholder="Fetched from account"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm opacity-80 cursor-not-allowed"
              style={{
                backgroundColor: 'var(--nyro-elevated)',
                borderColor: fieldErrors.email ? 'var(--nyro-danger)' : 'var(--nyro-border)',
                color: 'var(--nyro-text-primary)',
              }}
            />
          </div>
          {fieldErrors.email && (
            <p className="text-xs mt-1" style={{ color: 'var(--nyro-danger)' }}>
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="kyc-businessType"
            className="block text-xs font-semibold mb-1.5"
            style={{ color: 'var(--nyro-text-primary)' }}
          >
            Business Type
          </label>
          <div className="relative">
            <Building2
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--nyro-text-muted)' }}
            />
            <select
              id="kyc-businessType"
              value={formData.businessType || 'Sole Proprietorship'}
              onChange={(e) => onChange({ businessType: e.target.value })}
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--nyro-primary)] cursor-pointer"
              style={{
                backgroundColor: 'var(--nyro-surface)',
                borderColor: 'var(--nyro-border)',
                color: 'var(--nyro-text-primary)',
              }}
            >
              {BUSINESS_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div>
        <label
          htmlFor="kyc-shopAddress"
          className="block text-xs font-semibold mb-1.5"
          style={{ color: 'var(--nyro-text-primary)' }}
        >
          Shop / Commercial Address
        </label>
        <div className="relative">
          <MapPin
            className="w-4 h-4 absolute left-3.5 top-3.5 pointer-events-none"
            style={{ color: 'var(--nyro-text-muted)' }}
          />
          <textarea
            id="kyc-shopAddress"
            rows={2}
            value={formData.shopAddress || ''}
            onChange={(e) => {
              onChange({ shopAddress: e.target.value })
              setFieldErrors((p) => ({ ...p, shopAddress: '' }))
            }}
            placeholder="Full shop number, street, city, state"
            className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--nyro-primary)]"
            style={{
              backgroundColor: 'var(--nyro-surface)',
              borderColor: fieldErrors.shopAddress ? 'var(--nyro-danger)' : 'var(--nyro-border)',
              color: 'var(--nyro-text-primary)',
            }}
          />
        </div>
        {fieldErrors.shopAddress && (
          <p className="text-xs mt-1" style={{ color: 'var(--nyro-danger)' }}>
            {fieldErrors.shopAddress}
          </p>
        )}
      </div>

      {isSaving && (
        <p className="text-xs font-medium" style={{ color: 'var(--nyro-text-muted)' }}>
          Saving details and sending verification OTP...
        </p>
      )}
    </form>
  )
}
