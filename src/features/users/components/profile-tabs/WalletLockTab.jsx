import { useState } from 'react'
import { toast } from 'sonner'
import { Lock, ShieldAlert, Unlock, Wallet } from 'lucide-react'
import { updateBackendUser } from '../../api/usersApi'

/**
 * Tab 5 (Admin only): Payout Lock Status & Daily Transaction Limit Controls.
 */
export default function WalletLockTab({ userId, profile, onUpdated }) {
  const [locked, setLocked] = useState(Boolean(profile?.wallet_locked))
  const [dailyLimit, setDailyLimit] = useState(String(profile?.daily_limit ?? 500000))
  const [isSaving, setIsSaving] = useState(false)

  const handleSaveControls = async (e) => {
    e.preventDefault()
    setIsSaving(true)
    try {
      await updateBackendUser(userId || profile?.id, {
        wallet_locked: locked,
        daily_limit: Number(dailyLimit) || 500000,
      })
      toast.success('Wallet lock and daily limit updated.')
      await onUpdated?.()
    } catch {
      toast.error('Unable to update wallet controls.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSaveControls} className="space-y-5 max-w-2xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-borderDefault bg-subtle/60 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-inkPrimary">
              {locked ? (
                <Lock className="w-4 h-4 text-rose-500" />
              ) : (
                <Unlock className="w-4 h-4 text-emerald-500" />
              )}
              <span>Payout Lock Status</span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                locked
                  ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                  : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {locked ? 'Frozen' : 'Unlocked'}
            </span>
          </div>

          <p className="text-xs text-inkMuted">
            Control whether outbound IMPS/NEFT payouts are permitted for this wallet.
          </p>

          <button
            type="button"
            onClick={() => setLocked((prev) => !prev)}
            className="px-3.5 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
          >
            {locked ? 'Unlock Outbound Payouts' : 'Freeze Outbound Payouts'}
          </button>
        </div>

        <div className="rounded-2xl border border-borderDefault bg-subtle/60 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-inkPrimary">
            <Wallet className="w-4 h-4 text-brand" />
            <span>Daily Transaction Limit</span>
          </div>

          <input
            type="number"
            min="1000"
            step="1000"
            value={dailyLimit}
            onChange={(e) => setDailyLimit(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-borderDefault bg-surface text-sm font-bold text-inkPrimary tabular-nums"
          />

          <p className="text-[11.5px] text-inkMuted flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>Maximum cumulative daily debit ceiling (INR).</span>
          </p>
        </div>
      </div>

      <button
        type="submit"
        disabled={isSaving}
        className="px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-60 btn-brand"
      >
        {isSaving ? 'Saving...' : 'Save Wallet Controls'}
      </button>
    </form>
  )
}
