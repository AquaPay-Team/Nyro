import { useState, useEffect } from 'react'

const maskAadhaar = (val = '') => {
  const digits = String(val).replace(/\D/g, '')
  if (digits.length < 4) return 'Not Provided'
  return `XXXX-XXXX-${digits.slice(-4)}`
}

export default function CustomerVerificationCard({
  mobile,
  verifiedCustomer,
  accountCount = 0,
  maxAccounts = 10,
  isSubmitting = false,
  onVerifyCustomer,
}) {
  const [fullName, setFullName] = useState('')
  const [dob, setDob] = useState('')
  const [city, setCity] = useState('')
  const [aadhaar, setAadhaar] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setFullName('')
    setDob('')
    setCity('')
    setAadhaar('')
    setError('')
  }, [mobile])

  if (verifiedCustomer) {
    const summaryTiles = [
      { label: 'Full Name', value: verifiedCustomer.fullName },
      { label: 'Date of Birth', value: verifiedCustomer.dob },
      { label: 'City', value: verifiedCustomer.city },
      {
        label: 'Aadhaar Number',
        value: verifiedCustomer.aadhaar
          ? maskAadhaar(verifiedCustomer.aadhaar)
          : 'Not Provided',
      },
    ]

    return (
      <div className="bg-surface border border-borderDefault rounded-2xl p-5 shadow-xs space-y-4 transition-shadow duration-200 hover:shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-borderSubtle">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[13px] font-bold border border-emerald-500/20 shrink-0">
              ✓
            </span>
            <div>
              <h2 className="text-[15px] font-bold text-inkPrimary leading-snug">
                Customer Verification
              </h2>
              <p className="text-[12px] text-inkMuted mt-0.5 tabular-nums">
                Verified customer profile · +91 {verifiedCustomer.mobile || mobile}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#2E489E]/10 text-[#2E489E] dark:bg-blue-950/50 dark:text-blue-300 tabular-nums">
              {accountCount} / {maxAccounts} Bank Accounts
            </span>
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-emerald-700 dark:text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Verified
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {summaryTiles.map((tile) => (
            <div
              key={tile.label}
              className="rounded-xl bg-subtle/70 border border-borderSubtle border-l-[3px] border-l-[#2E489E]/60 px-4 py-3 transition-colors hover:bg-subtle"
            >
              <span className="block text-[11px] font-medium text-inkMuted uppercase tracking-wide">
                {tile.label}
              </span>
              <span className="block text-[13.5px] font-semibold text-inkPrimary mt-0.5 truncate tabular-nums">
                {tile.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (isSubmitting) return
    if (!fullName.trim() || !dob.trim() || !city.trim()) {
      setError('Please enter Full Name, Date of Birth, and City.')
      return
    }
    const aadhaarDigits = String(aadhaar || '').replace(/\D/g, '')
    if (aadhaarDigits && aadhaarDigits.length !== 12) {
      setError('Please enter a valid 12-digit Aadhaar number.')
      return
    }

    setError('')
    onVerifyCustomer({
      mobile,
      fullName: fullName.trim(),
      dob,
      city: city.trim(),
      aadhaar: aadhaarDigits,
    })
  }

  return (
    <div className="bg-surface border border-borderDefault rounded-2xl p-5 sm:p-6 shadow-xs transition-shadow duration-200 hover:shadow-sm">
      <div className="flex items-center gap-3 pb-4 mb-5 border-b border-borderSubtle">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#2E489E]/10 text-[#2E489E] dark:bg-blue-950/50 dark:text-blue-300 text-[13px] font-bold border border-[#2E489E]/15 shrink-0">
          2
        </span>
        <div>
          <h2 className="text-[15.5px] font-bold text-inkPrimary leading-snug">
            Customer Verification
          </h2>
          <p className="text-[12px] text-inkMuted mt-0.5">
            Complete customer details to unlock beneficiary registration and payouts.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-[12px] font-semibold text-inkPrimary mb-1.5">
              Mobile Number
            </label>
            <input
              type="text"
              readOnly
              value={mobile}
              className="w-full h-11 px-3.5 rounded-xl border border-borderDefault bg-subtle/60 text-[13px] font-semibold text-inkSecondary focus:outline-none tabular-nums"
            />
          </div>

          <div className="sm:col-span-1 lg:col-span-2">
            <label
              htmlFor="cust-full-name"
              className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
            >
              Full Name
            </label>
            <input
              id="cust-full-name"
              type="text"
              value={fullName}
              disabled={isSubmitting}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter customer name"
              className="w-full h-11 px-3.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#2E489E] focus:ring-2 focus:ring-[#2E489E]/15 disabled:opacity-60 transition-all"
            />
          </div>

          <div>
            <label
              htmlFor="cust-dob"
              className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
            >
              Date of Birth
            </label>
            <input
              id="cust-dob"
              type="date"
              value={dob}
              disabled={isSubmitting}
              onChange={(e) => setDob(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary focus:outline-none focus:border-[#2E489E] focus:ring-2 focus:ring-[#2E489E]/15 disabled:opacity-60 transition-all"
            />
          </div>

          <div>
            <label
              htmlFor="cust-city"
              className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
            >
              City
            </label>
            <input
              id="cust-city"
              type="text"
              value={city}
              disabled={isSubmitting}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Enter city"
              className="w-full h-11 px-3.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#2E489E] focus:ring-2 focus:ring-[#2E489E]/15 disabled:opacity-60 transition-all"
            />
          </div>

          <div>
            <label
              htmlFor="cust-aadhaar"
              className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
            >
              Aadhaar Number (Optional)
            </label>
            <input
              id="cust-aadhaar"
              type="text"
              inputMode="numeric"
              maxLength={12}
              value={aadhaar}
              disabled={isSubmitting}
              onChange={(e) =>
                setAadhaar(e.target.value.replace(/\D/g, '').slice(0, 12))
              }
              placeholder="Enter 12-digit Aadhaar"
              className="w-full h-11 px-3.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#2E489E] focus:ring-2 focus:ring-[#2E489E]/15 tabular-nums disabled:opacity-60 transition-all"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-borderSubtle">
          {error ? (
            <p className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          ) : (
            <p className="text-[11.5px] text-inkMuted">
              Maximum {maxAccounts} bank accounts allowed per mobile number.
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="h-11 px-6 rounded-xl text-white text-[13px] font-semibold transition-all duration-150 active:scale-[0.98] shadow-sm shadow-[#2E489E]/20 cursor-pointer btn-brand disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Verifying...' : 'Verify Customer'}
          </button>
        </div>
      </form>
    </div>
  )
}