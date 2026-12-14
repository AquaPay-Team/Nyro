import { useState } from 'react'
import { toast } from 'sonner'
import { Building, CheckCircle2, Landmark, Loader2 } from 'lucide-react'
import { kycApi, parseApiError } from '../api/kycApi'

const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/

/**
 * Step 4: Settlement Bank Account Details.
 */
export default function Step4BankDetails({ formData, onChange, onStepComplete }) {
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedConfirmed, setSavedConfirmed] = useState(Boolean(formData.bankName))

  const handleSaveBank = async (e) => {
    e.preventDefault()
    const acc = String(formData.accountNumber || '').trim()
    const confirmAcc = String(formData.confirmAccountNumber || '').trim()
    const ifsc = String(formData.ifscCode || '').trim().toUpperCase()

    if (!/^\d{9,18}$/.test(acc)) {
      setError('Account number must be between 9 and 18 digits.')
      return
    }
    if (acc !== confirmAcc) {
      setError('Account number and confirmation account number must match.')
      return
    }
    if (!IFSC_REGEX.test(ifsc)) {
      setError('Enter a valid 11-character IFSC code (e.g. SBIN0001234).')
      return
    }

    setError('')
    setIsSaving(true)
    try {
      const res = await kycApi.saveBankDetails({ ifscCode: ifsc, accountNumber: acc })
      const bankName = res?.bankName || 'Verified Settlement Bank'
      onChange({
        accountNumber: acc,
        confirmAccountNumber: confirmAcc,
        ifscCode: ifsc,
        bankName,
      })
      setSavedConfirmed(true)
      toast.success(`Bank details verified (${bankName}).`)
      onStepComplete?.(4, false)
    } catch (err) {
      const { message } = parseApiError(err, 'Unable to verify bank details.')
      setError(message)
      toast.error(message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSaveBank} className="space-y-5 max-w-xl">
      <div className="border-b pb-3" style={{ borderColor: 'var(--nyro-border)' }}>
        <h2 className="text-base font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
          Step 4: Settlement Bank Details
        </h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--nyro-text-muted)' }}>
          Link your primary business bank account for payouts and T+1 settlements.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="kyc-accountNumber"
            className="block text-xs font-semibold mb-1.5"
            style={{ color: 'var(--nyro-text-primary)' }}
          >
            Account Number
          </label>
          <input
            id="kyc-accountNumber"
            type="text"
            inputMode="numeric"
            maxLength={18}
            value={formData.accountNumber || ''}
            onChange={(e) => {
              onChange({ accountNumber: e.target.value.replace(/\D/g, '').slice(0, 18) })
              setSavedConfirmed(false)
              setError('')
            }}
            placeholder="9–18 digit account number"
            className="w-full px-3.5 py-2.5 rounded-xl border text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--nyro-primary)]"
            style={{
              backgroundColor: 'var(--nyro-surface)',
              borderColor: 'var(--nyro-border)',
              color: 'var(--nyro-text-primary)',
            }}
          />
        </div>

        <div>
          <label
            htmlFor="kyc-confirmAccountNumber"
            className="block text-xs font-semibold mb-1.5"
            style={{ color: 'var(--nyro-text-primary)' }}
          >
            Confirm Account Number
          </label>
          <input
            id="kyc-confirmAccountNumber"
            type="text"
            inputMode="numeric"
            maxLength={18}
            value={formData.confirmAccountNumber || ''}
            onChange={(e) => {
              onChange({ confirmAccountNumber: e.target.value.replace(/\D/g, '').slice(0, 18) })
              setSavedConfirmed(false)
              setError('')
            }}
            placeholder="Re-enter account number"
            className="w-full px-3.5 py-2.5 rounded-xl border text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--nyro-primary)]"
            style={{
              backgroundColor: 'var(--nyro-surface)',
              borderColor: 'var(--nyro-border)',
              color: 'var(--nyro-text-primary)',
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
        <div>
          <label
            htmlFor="kyc-ifscCode"
            className="block text-xs font-semibold mb-1.5"
            style={{ color: 'var(--nyro-text-primary)' }}
          >
            IFSC Code
          </label>
          <div className="relative">
            <Landmark
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--nyro-text-muted)' }}
            />
            <input
              id="kyc-ifscCode"
              type="text"
              maxLength={11}
              value={formData.ifscCode || ''}
              onChange={(e) => {
                onChange({ ifscCode: e.target.value.toUpperCase() })
                setSavedConfirmed(false)
                setError('')
              }}
              placeholder="SBIN0001234"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[var(--nyro-primary)]"
              style={{
                backgroundColor: 'var(--nyro-surface)',
                borderColor: 'var(--nyro-border)',
                color: 'var(--nyro-text-primary)',
              }}
            />
          </div>
        </div>

        <div>
          <label
            className="block text-xs font-semibold mb-1.5"
            style={{ color: 'var(--nyro-text-primary)' }}
          >
            Bank Name
          </label>
          <div
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-sm"
            style={{
              backgroundColor: 'var(--nyro-elevated)',
              borderColor: 'var(--nyro-border)',
              color: formData.bankName ? 'var(--nyro-text-primary)' : 'var(--nyro-text-muted)',
            }}
          >
            <Building className="w-4 h-4 shrink-0" />
            <span className="truncate">{formData.bankName || 'Auto-populated on save'}</span>
          </div>
        </div>
      </div>

      {error && (
        <p className="text-xs font-medium" style={{ color: 'var(--nyro-danger)' }}>
          {error}
        </p>
      )}

      {savedConfirmed && formData.bankName && (
        <div
          className="rounded-xl border p-3.5 flex items-center gap-2.5 text-xs"
          style={{
            backgroundColor: 'var(--nyro-elevated)',
            borderColor: 'var(--nyro-success)',
            color: 'var(--nyro-text-primary)',
          }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--nyro-success)' }} />
          <span>
            Verified settlement account: <strong>{formData.bankName}</strong> ({formData.ifscCode})
          </span>
        </div>
      )}

      <button
        type="submit"
        disabled={isSaving}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
        style={{ backgroundColor: 'var(--nyro-primary)' }}
      >
        {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        <span>{isSaving ? 'Verifying Bank...' : 'Save & Verify Bank Details'}</span>
      </button>
    </form>
  )
}
