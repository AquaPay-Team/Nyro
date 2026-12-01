
import { useState } from 'react'

export default function CustomerVerification({
  mobile,
  onVerify,
  isVerifying = false,
  verified = false,
}) {
  const [form, setForm] = useState({
    name: '',
    dob: '',
    city: '',
    aadhaar: '',
  })

  const [error, setError] = useState('')

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]:
        name === 'aadhaar'
          ? value.replace(/\D/g, '').slice(0, 12)
          : value,
    }))

    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (
      !form.name.trim() ||
      !form.dob ||
      !form.city.trim() ||
      form.aadhaar.length !== 12
    ) {
      setError('Please complete all fields with valid details.')
      return
    }

    try {
      await onVerify?.(form)
    } catch {
      setError('Verification could not be completed. Please try again.')
    }
  }

  if (verified) return null

  return (
    <section className="w-full rounded-2xl border border-borderDefault bg-surface p-5 shadow-sm">
      {/* Form Heading */}
      <div className="mb-5">
        <h2 className="text-base font-bold text-inkPrimary">
          Customer Verification
        </h2>
        <p className="mt-1 text-xs text-inkMuted">
          Complete customer details to continue.
        </p>
      </div>

      {/* Verification Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Mobile Number" value={mobile} readOnly />

        <Field
          label="Full Name"
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="Enter customer name"
        />

        <Field
          label="Date of Birth"
          name="dob"
          type="date"
          value={form.dob}
          onChange={handleChange}
        />

        <Field
          label="City"
          name="city"
          value={form.city}
          onChange={handleChange}
          placeholder="Enter city"
        />

        <Field
          label="Aadhaar Number"
          name="aadhaar"
          value={form.aadhaar}
          onChange={handleChange}
          placeholder="Enter 12-digit Aadhaar number"
          maxLength={12}
        />

        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={isVerifying}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isVerifying ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Verifying...
            </>
          ) : (
            'Verify Customer'
          )}
        </button>
      </form>
    </section>
  )
}

function Field({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = 'text',
  readOnly = false,
  maxLength,
}) {
  const fieldId = name || 'payout-mobile-display'

  return (
    <div>
      <label
        htmlFor={fieldId}
        className="mb-1.5 block text-xs font-semibold text-inkSecondary"
      >
        {label}
      </label>

      <input
        id={fieldId}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        readOnly={readOnly}
        maxLength={maxLength}
        required={!readOnly}
        className="w-full rounded-lg border border-borderDefault bg-surface px-3 py-2.5 text-sm text-inkPrimary outline-none transition focus:border-brand read-only:bg-subtle"
      />
    </div>
  )
}
