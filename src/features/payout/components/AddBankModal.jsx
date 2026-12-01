
import { useState } from 'react'

const indianBanks = [
  'State Bank of India',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Punjab National Bank',
  'Bank of Baroda',
  'Canara Bank',
  'Union Bank of India',
  'Bank of India',
  'Indian Bank',
  'Central Bank of India',
  'Indian Overseas Bank',
  'UCO Bank',
  'Bank of Maharashtra',
  'Punjab & Sind Bank',
  'IDBI Bank',
  'Yes Bank',
  'IndusInd Bank',
  'Federal Bank',
  'IDFC FIRST Bank',
  'Bandhan Bank',
  'RBL Bank',
  'AU Small Finance Bank',
  'South Indian Bank',
  'Karnataka Bank',
  'City Union Bank',
  'Karur Vysya Bank',
  'Equitas Small Finance Bank',
  'Jana Small Finance Bank',
  'Other Bank',
]

export default function AddBankModal({ open, onClose, onSave }) {
  const [error, setError] = useState('')

  if (!open) return null

  const handleSubmit = (event) => {
    event.preventDefault()
    setError('')

    const formData = new FormData(event.currentTarget)

    const bankDetails = {
      name: String(formData.get('name') || '').trim(),
      bank: String(formData.get('bank') || '').trim(),
      accountNumber: String(formData.get('accountNumber') || '').trim(),
      ifsc: String(formData.get('ifsc') || '').trim().toUpperCase(),
    }

    if (
      !bankDetails.name ||
      !bankDetails.bank ||
      !bankDetails.accountNumber ||
      !bankDetails.ifsc
    ) {
      setError('Please complete all bank account details.')
      return
    }

    // Validate Indian IFSC format
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(bankDetails.ifsc)) {
      setError('Enter a valid 11-character IFSC code.')
      return
    }

    onSave?.(bankDetails)
    event.currentTarget.reset()
    setError('')
  }

  const handleClose = () => {
    setError('')
    onClose?.()
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#0F1E3D]/55 p-4 backdrop-blur-sm">
      <div className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-borderDefault bg-surface shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-borderDefault p-5">
          <div>
            <h2 className="text-lg font-bold text-inkPrimary">
              Add Bank Account
            </h2>
            <p className="mt-1 text-xs text-inkMuted">
              Enter beneficiary bank details.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-xl text-inkMuted transition hover:bg-subtle"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {/* Bank Account Form */}
        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <Field
            name="name"
            label="Account Holder Name"
            placeholder="Enter account holder name"
          />

          <div>
            <label
              htmlFor="bank"
              className="mb-1.5 block text-xs font-semibold text-inkSecondary"
            >
              Bank Name
            </label>

            <select
              id="bank"
              name="bank"
              required
              defaultValue=""
              className="w-full rounded-lg border border-borderDefault bg-surface px-3 py-3 text-sm text-inkPrimary outline-none transition focus:border-brand"
            >
              <option value="" disabled>
                Select bank
              </option>

              {indianBanks.map((bank) => (
                <option key={bank} value={bank}>
                  {bank}
                </option>
              ))}
            </select>
          </div>

          <Field
            name="accountNumber"
            label="Account Number"
            placeholder="Enter account number"
            inputMode="numeric"
          />

          <Field
            name="ifsc"
            label="IFSC Code"
            placeholder="e.g. HDFC0001234"
            maxLength={11}
            autoCapitalize="characters"
          />

          <p className="text-xs leading-5 text-inkMuted">
            IFSC is branch-specific. Enter the IFSC printed on the beneficiary's
            bank details and verify it before processing a payout.
          </p>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
            >
              {error}
            </p>
          )}

          {/* Modal Actions */}
          <div className="flex justify-end gap-3 border-t border-borderDefault pt-5">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg border border-borderDefault px-5 py-2.5 text-sm font-semibold text-inkSecondary transition hover:bg-subtle"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Add Account
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Field({
  name,
  label,
  placeholder,
  maxLength,
  inputMode,
  autoCapitalize,
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-1.5 block text-xs font-semibold text-inkSecondary"
      >
        {label}
      </label>

      <input
        id={name}
        name={name}
        type="text"
        required
        placeholder={placeholder}
        maxLength={maxLength}
        inputMode={inputMode}
        autoCapitalize={autoCapitalize}
        autoComplete="off"
        className="w-full rounded-lg border border-borderDefault bg-surface px-3 py-3 text-sm text-inkPrimary outline-none transition focus:border-brand"
      />
    </div>
  )
}
