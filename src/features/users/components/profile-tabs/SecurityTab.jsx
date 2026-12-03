import { useState } from 'react'
import { toast } from 'sonner'
import { KeyRound, Loader2, Shield } from 'lucide-react'
import { parseApiError, resetBackendUserPassword } from '../../api/usersApi'

/**
 * Reusable password form shared by inline own-profile security & Admin Reset Password dialog.
 */
export function PasswordUpdateForm({ targetUserId = null, compact = false, onSuccess }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const isAdminReset = Boolean(targetUserId)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!isAdminReset && !currentPassword) {
      setError('Enter your current password.')
      return
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.')
      return
    }

    setError('')
    setIsSubmitting(true)
    try {
      await resetBackendUserPassword(targetUserId, {
        ...(isAdminReset ? {} : { currentPassword }),
        newPassword,
        confirmPassword,
      })
      toast.success(isAdminReset ? 'User password reset successfully.' : 'Password updated successfully.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      onSuccess?.()
    } catch (err) {
      const { message } = parseApiError(err, 'Failed to update password.')
      setError(message)
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className={compact ? 'space-y-3.5 max-w-md' : 'space-y-4 max-w-lg'}>
      {!isAdminReset && (
        <div>
          <label className="block text-xs font-semibold text-inkSecondary mb-1.5">
            Current Password
          </label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Enter current password"
            className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-sm text-inkPrimary focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
          />
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-inkSecondary mb-1.5">
          New Password
        </label>
        <input
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Minimum 8 characters"
          className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-sm text-inkPrimary focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-inkSecondary mb-1.5">
          Confirm New Password
        </label>
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter new password"
          className="w-full px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface text-sm text-inkPrimary focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
        />
      </div>

      {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-60 btn-brand"
      >
        {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
        <span>{isSubmitting ? 'Updating...' : isAdminReset ? 'Reset Password' : 'Update Password'}</span>
      </button>
    </form>
  )
}

/**
 * Tab 3: Security & Password Management.
 */
export default function SecurityTab({
  profile,
  admin,
  ownProfile,
  onOpenResetDialog,
}) {
  if (ownProfile) {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-bold text-inkPrimary">Change Account Password</h3>
          <p className="text-xs text-inkMuted mt-0.5">
            Update your portal password regularly to keep your account secure.
          </p>
        </div>
        <PasswordUpdateForm compact />
      </div>
    )
  }

  const canAdminReset = admin && Number(profile?.role_id) !== 1

  return (
    <div className="rounded-xl border border-borderDefault bg-subtle/60 p-5 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-brandTint text-brand flex items-center justify-center shrink-0">
          <Shield className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-inkPrimary">Administrative Password Reset</h3>
          <p className="text-xs text-inkMuted mt-0.5">
            {canAdminReset
              ? `Reset portal login credentials for ${profile?.name || 'this user'}.`
              : 'Password reset is restricted for peer Administrator accounts.'}
          </p>
        </div>
      </div>

      {canAdminReset && (
        <button
          type="button"
          onClick={onOpenResetDialog}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer btn-brand"
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span>Reset User Password</span>
        </button>
      )}
    </div>
  )
}
