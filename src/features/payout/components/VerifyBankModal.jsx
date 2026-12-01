export default function VerifyBankModal({
  open,
  beneficiary,
  onClose,
  onConfirm,
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#0F1E3D]/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-brand">
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M3 10h18M5 10V20H19V10M4 10L12 3L20 10M9 14h6M9 17h6" />
          </svg>
        </div>

        <div className="mt-4 text-center">
          <h2 className="text-lg font-bold text-inkPrimary">
            Verify Bank Account
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-inkMuted">
            Are you sure you want to verify this account?
          </p>
        </div>

        {beneficiary && (
          <div className="mt-5 rounded-xl border border-borderDefault bg-subtle p-4">
            <p className="text-sm font-semibold text-inkPrimary">
              {beneficiary.name}
            </p>
            <p className="mt-1 text-xs text-inkMuted">
              {beneficiary.bank}
            </p>
            <p className="mt-2 text-xs text-inkSecondary">
              Account: {beneficiary.accountNumber}
            </p>
            <p className="mt-1 text-xs text-inkSecondary">
              IFSC: {beneficiary.ifsc}
            </p>
          </div>
        )}

        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-borderDefault px-6 py-2.5 text-sm font-semibold text-inkSecondary hover:bg-subtle"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90"
          >
            Verify
          </button>
        </div>
      </div>
    </div>
  )
}
