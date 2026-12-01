export default function CustomerDetails({ customer }) {
  if (!customer) return null

  return (
    <section className="rounded-2xl border border-borderDefault bg-surface p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-inkPrimary">
            Customer Details
          </h2>
          <p className="mt-1 text-xs text-inkMuted">
            Registered customer information
          </p>
        </div>

        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          Customer Found
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Detail label="Full Name" value={customer.name} />
        <Detail label="Date of Birth" value={customer.dob} />
        <Detail label="City" value={customer.city} />
        <Detail label="Aadhaar Number" value={customer.aadhaar} />
      </div>

      <div className="mt-5 rounded-lg border border-blue-100 bg-blue-50 px-4 py-3">
        <p className="text-xs font-medium leading-relaxed text-blue-800">
          You can add a maximum of 10 bank accounts per mobile number.
        </p>
      </div>
    </section>
  )
}

function Detail({ label, value }) {
  return (
    <div className="rounded-xl bg-subtle p-3">
      <p className="text-xs text-inkMuted">{label}</p>
      <p className="mt-1 text-sm font-semibold text-inkPrimary">
        {value || '—'}
      </p>
    </div>
  )
}
