import { useState, useEffect } from 'react'

/**
 * Step 2 / Verified Summary card in Payout Management:
 * - Before verification: collects Full Name, DOB, City, Aadhaar Number.
 * - After verification: renders NYRO verified customer summary tiles.
 */
export default function CustomerVerificationCard({
  mobile,
  verifiedCustomer,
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
      { label: 'Aadhaar Number', value: verifiedCustomer.aadhaar },
    ]

    return (
      <div className="bg-surface border border-borderDefault rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-borderSubtle">
          <div>
            <h2 className="text-[16px] font-bold text-inkPrimary leading-snug">
              Customer Verification
            </h2>
            <p className="text-[12px] text-inkMuted mt-0.5">
              Verified customer profile details
            </p>
          </div>
          <span className="text-[11.5px] font-semibold text-emerald-700 dark:text-emerald-400">
            Verified
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {summaryTiles.map((tile) => (
            <div
              key={tile.label}
              className="rounded-xl bg-subtle/80 border border-borderSubtle px-4 py-3"
            >
              <span className="block text-[11px] font-medium text-inkMuted">
                {tile.label}
              </span>
              <span className="block text-[13px] font-semibold text-inkPrimary mt-0.5 truncate tabular-nums">
                {tile.value}
              </span>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-[#EFF6FF] dark:bg-blue-500/10 border border-[#DBEAFE] dark:border-blue-500/30 px-4 py-2.5 text-[12px] font-medium text-[#1D4ED8] dark:text-blue-300">
          You can add a maximum of 10 bank accounts per mobile number.
        </div>
      </div>
    )
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!fullName.trim() || !dob.trim() || !city.trim()) {
      setError('Please enter Full Name, Date of Birth, and City.')
      return
    }
    if (aadhaar.length !== 12) {
      setError('Please enter a valid 12-digit Aadhaar number.')
      return
    }

    setError('')
    onVerifyCustomer({
      mobile,
      fullName: fullName.trim(),
      dob,
      city: city.trim(),
      aadhaar,
    })
  }

  return (
    <div className="bg-surface border border-borderDefault rounded-2xl p-6 shadow-xs">
      <div className="pb-4 mb-5 border-b border-borderSubtle">
        <h2 className="text-[16px] font-bold text-inkPrimary leading-snug">
          Customer Verification
        </h2>
        <p className="text-[12.5px] text-inkMuted mt-0.5">
          Complete customer details to continue.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[12.5px] font-semibold text-inkPrimary mb-1.5">
            Mobile Number
          </label>
          <input
            type="text"
            readOnly
            value={mobile}
            className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-subtle/60 text-[13px] font-medium text-inkPrimary focus:outline-none tabular-nums"
          />
        </div>

        <div>
          <label
            htmlFor="cust-full-name"
            className="block text-[12.5px] font-semibold text-inkPrimary mb-1.5"
          >
            Full Name
          </label>
          <input
            id="cust-full-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Enter customer name"
            className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="cust-dob"
              className="block text-[12.5px] font-semibold text-inkPrimary mb-1.5"
            >
              Date of Birth
            </label>
            <input
              id="cust-dob"
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15"
            />
          </div>

          <div>
            <label
              htmlFor="cust-city"
              className="block text-[12.5px] font-semibold text-inkPrimary mb-1.5"
            >
              City
            </label>
            <input
              id="cust-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Enter city"
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="cust-aadhaar"
            className="block text-[12.5px] font-semibold text-inkPrimary mb-1.5"
          >
            Aadhaar Number
          </label>
          <input
            id="cust-aadhaar"
            type="text"
            inputMode="numeric"
            maxLength={12}
            value={aadhaar}
            onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, '').slice(0, 12))}
            placeholder="Enter 12-digit Aadhaar number"
            className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15 tabular-nums"
          />
        </div>

        {error && (
          <p className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="w-full mt-2 py-2.5 px-4 rounded-lg bg-[#243C88] hover:bg-[#1E3A8A] text-white text-[13px] font-semibold transition-colors shadow-xs cursor-pointer"
        >
          Verify Customer
        </button>
      </form>
    </div>
  )
}
