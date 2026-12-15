import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { SERVICE_CATALOG } from './serviceCatalog'
import { PATHS } from '../../routes/paths'
import { useTenant } from '../../tenants/TenantProvider'
import { usePortalServices } from '../../hooks/usePortalServices'
import BbpsCreditCardPanel from './components/BbpsCreditCardPanel'

/**
 * Dedicated routed Service Workspace covering BBPS, Offline Credit Card,
 * CMS, and AEPS using a unified data-driven schema.
 */
export default function ServiceWorkspaceView({ onSubmitEntry, onShowToast }) {
  const { serviceSlug } = useParams()
  const navigate = useNavigate()
  const { isFeatureEnabled } = useTenant()
  const { isPortalServiceEnabled } = usePortalServices()

  const service = SERVICE_CATALOG[serviceSlug]

  const buildInitialFields = (svc) => {
    if (!svc) return {}
    return svc.fields.reduce((acc, f) => {
      acc[f.name] = f.defaultValue || ''
      return acc
    }, {})
  }

  const [amount, setAmount] = useState(service?.defaultAmount || '1000')
  const [fields, setFields] = useState(() => buildInitialFields(service))
  const [recentSubmissions, setRecentSubmissions] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!service) return
    setAmount(service.defaultAmount)
    setFields(buildInitialFields(service))
    setRecentSubmissions([])
    setError('')
  }, [serviceSlug])

  if (!service) {
    return (
      <div className="bg-surface border border-borderDefault rounded-2xl p-8 text-center space-y-3">
        <h2 className="text-base font-bold text-inkPrimary">Service Not Found</h2>
        <p className="text-xs text-inkMuted">The requested service rail could not be located.</p>
        <button
          type="button"
          onClick={() => navigate(PATHS.USER_DASHBOARD)}
          className="px-4 py-2 rounded-lg text-white text-xs font-semibold btn-brand cursor-pointer"
        >
          Back to Dashboard
        </button>
      </div>
    )
  }

  if (service.featureKey && !isFeatureEnabled(service.featureKey)) {
    return (
      <div className="bg-surface border border-borderDefault rounded-2xl p-8 text-center space-y-2">
        <h2 className="text-base font-bold text-inkPrimary">Service Disabled for Tenant</h2>
        <p className="text-xs text-inkMuted">
          {service.name} is disabled by the active white-label configuration.
        </p>
      </div>
    )
  }

  if (service.portalCode && !isPortalServiceEnabled(service.portalCode)) {
    return (
      <div className="bg-surface border border-borderDefault rounded-2xl p-8 text-center space-y-3">
        <h2 className="text-base font-bold text-inkPrimary">Service Disabled by Admin</h2>
        <p className="text-xs text-inkMuted">
          {service.name} is currently turned off in Service Manager.
        </p>
        <button
          type="button"
          onClick={() => navigate(PATHS.USER_DASHBOARD)}
          className="px-4 py-2 rounded-lg text-white text-xs font-semibold btn-brand cursor-pointer"
        >
          Back to Dashboard
        </button>
      </div>
    )
  }

  const numericAmount = parseFloat(amount || '0') || 0
  const feeAmount = +(numericAmount * service.feeRate).toFixed(2)
  const netTotal = +(numericAmount + feeAmount).toFixed(2)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (numericAmount <= 0) {
      setError('Enter a valid amount greater than zero.')
      return
    }
    const missingRequired = service.fields.find(
      (f) => f.required && !String(fields[f.name] || '').trim(),
    )
    if (missingRequired) {
      setError(`Please enter ${missingRequired.label}.`)
      return
    }
    const invalidField = service.fields.find(
      (f) =>
        f.pattern &&
        String(fields[f.name] || '').trim() &&
        !f.pattern.test(String(fields[f.name]).trim()),
    )
    if (invalidField) {
      setError(invalidField.patternMessage || `Invalid ${invalidField.label}.`)
      return
    }

    setError('')
    await onSubmitEntry?.({
      amount: numericAmount.toFixed(2),
      product: service.productLabel,
    })

    setRecentSubmissions((prev) => [
      {
        id: `SVC-${Date.now()}`,
        amount: `₹${numericAmount.toFixed(2)}`,
        fee: `₹${feeAmount.toFixed(2)}`,
        detail: Object.values(fields).filter(Boolean).slice(0, 2).join(' · ') || service.name,
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev.slice(0, 4),
    ])
    onShowToast?.(`${service.name} transaction of ₹${numericAmount.toFixed(2)} processed`)
  }

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px] text-inkMuted">
            <button
              type="button"
              onClick={() => navigate(PATHS.USER_DASHBOARD)}
              className="hover:text-inkPrimary transition-colors cursor-pointer"
            >
              Dashboard
            </button>
            <span>/</span>
            <span>Services</span>
            <span>/</span>
            <span className="text-inkSecondary font-medium">{service.name}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
            <h1 className="text-[22px] font-bold text-inkPrimary tracking-tight leading-tight">
              {service.title}
            </h1>
          </div>
          <p className="text-[13px] text-inkMuted mt-0.5">{service.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => navigate(PATHS.USER_DASHBOARD)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-[12.5px] font-semibold text-inkPrimary shadow-xs transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-inkSecondary" />
          <span>Back to Dashboard</span>
        </button>
      </div>

      {/* BBPS renders the dedicated Credit Cards & Fetch Bill console */}
      {serviceSlug === 'bbps' ? (
        <BbpsCreditCardPanel />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Form Card */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-surface border border-borderDefault rounded-2xl p-6 shadow-xs space-y-4"
          >
            <div className="pb-3 border-b border-borderSubtle">
              <h2 className="text-[16px] font-bold text-inkPrimary">Transaction Details</h2>
              <p className="text-[12px] text-inkMuted mt-0.5">
                Settlement SLA: {service.settlementEta}
              </p>
            </div>

            {service.fields.map((field) => {
              const fieldId = `svc-field-${serviceSlug}-${field.name}`
              return (
                <div key={field.name}>
                  <label
                    htmlFor={fieldId}
                    className="block text-[12.5px] font-semibold text-inkPrimary mb-1.5"
                  >
                    {field.label}
                  </label>
                  {field.type === 'select' ? (
                    <select
                      id={fieldId}
                      value={fields[field.name] || ''}
                      onChange={(e) =>
                        setFields((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary"
                    >
                      {field.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={fieldId}
                      type={field.type || 'text'}
                      maxLength={field.maxLength}
                      value={fields[field.name] || ''}
                      onChange={(e) =>
                        setFields((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      placeholder={field.placeholder}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[13px] text-inkPrimary placeholder:text-inkMuted"
                    />
                  )}
                </div>
              )
            })}

            <div>
              <label
                htmlFor="svc-field-amount"
                className="block text-[12.5px] font-semibold text-inkPrimary mb-1.5"
              >
                Amount (INR)
              </label>
              <input
                id="svc-field-amount"
                type="number"
                min="1"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-[14px] font-bold text-inkPrimary tabular-nums"
              />
              <div className="flex flex-wrap gap-2 mt-2.5">
                {service.presets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(preset)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${String(amount) === preset
                        ? 'bg-brandTint text-brand border-brand'
                        : 'bg-subtle text-inkSecondary border-borderDefault hover:text-inkPrimary'
                      }`}
                  >
                    ₹{Number(preset).toLocaleString('en-IN')}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl text-white text-[13px] font-semibold shadow-xs cursor-pointer btn-brand"
            >
              Process {service.name}
            </button>
          </form>

          {/* Summary & Recent Submissions */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-surface border border-borderDefault rounded-2xl p-6 shadow-xs space-y-3.5">
              <h2 className="text-[15.5px] font-bold text-inkPrimary">Charges Breakdown</h2>
              <div className="space-y-2 text-[13px] border-t border-borderSubtle pt-3">
                <div className="flex justify-between">
                  <span className="text-inkMuted">Principal Amount</span>
                  <span className="font-semibold text-inkPrimary tabular-nums">
                    ₹{numericAmount.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-inkMuted">
                    Platform Fee ({(service.feeRate * 100).toFixed(2)}%)
                  </span>
                  <span className="font-semibold text-inkPrimary tabular-nums">
                    ₹{feeAmount.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between pt-2.5 border-t border-borderSubtle font-bold text-[14px]">
                  <span className="text-inkPrimary">Total Debit</span>
                  <span className="text-brand tabular-nums">₹{netTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="bg-surface border border-borderDefault rounded-2xl p-6 shadow-xs space-y-3">
              <h2 className="text-[15.5px] font-bold text-inkPrimary">Session Activity</h2>
              {recentSubmissions.length === 0 ? (
                <p className="text-xs text-inkMuted">
                  No {service.name} transactions posted in this session yet.
                </p>
              ) : (
                <ul className="divide-y divide-borderSubtle text-[12.5px]">
                  {recentSubmissions.map((entry) => (
                    <li key={entry.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-inkPrimary truncate">{entry.detail}</div>
                        <div className="text-[11px] text-inkMuted tabular-nums">
                          {entry.id} · {entry.time}
                        </div>
                      </div>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                        {entry.amount}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}