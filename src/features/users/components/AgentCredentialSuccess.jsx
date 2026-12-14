import { useState } from 'react'
import { Check, CheckCircle2, Copy } from 'lucide-react'
import { getRoleMeta } from '../../../constants/roles'

/**
 * Displays newly created partner credentials for immediate copy/handoff.
 */
export default function AgentCredentialSuccess({ credentials, onDone }) {
  const [copiedField, setCopiedField] = useState('')

  const roleMeta = getRoleMeta(credentials?.roleSlug || credentials?.role || credentials?.roleId)

  const handleCopy = async (label, value) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedField(label)
      setTimeout(() => setCopiedField(''), 1800)
    } catch {
      // Clipboard unavailable
    }
  }

  const fullSummary = [
    `Portal Login Credentials (${roleMeta.name})`,
    `Name: ${credentials?.name || ''}`,
    `Email / Identifier: ${credentials?.email || ''}`,
    `Mobile: ${credentials?.mobile || ''}`,
    `Initial Password: ${credentials?.password || ''}`,
  ].join('\n')

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4">
        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <h4 className="text-sm font-bold text-inkPrimary">User Created &amp; Credentials Ready</h4>
          <p className="text-xs text-inkMuted mt-0.5">
            Share these login details with <strong>{credentials?.name}</strong>. On first sign in, they will be routed to complete KYC verification.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-borderDefault bg-subtle/60 p-4 space-y-2.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-inkMuted">Role</span>
          <strong className="text-inkPrimary">
            {roleMeta.name} ({roleMeta.slug})
          </strong>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-inkMuted">Login Email / ID</span>
          <strong className="font-mono text-inkPrimary truncate">{credentials?.email}</strong>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-inkMuted">Mobile</span>
          <strong className="tabular-nums text-inkPrimary">{credentials?.mobile}</strong>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-borderSubtle">
          <span className="text-inkMuted">Initial Password</span>
          <div className="flex items-center gap-2">
            <code className="px-2 py-1 rounded-md bg-surface border border-borderDefault font-mono text-[12px] font-bold text-inkPrimary">
              {credentials?.password}
            </code>
            <button
              type="button"
              onClick={() => handleCopy('password', credentials?.password || '')}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-borderDefault bg-surface hover:bg-subtle text-[11px] font-semibold text-inkPrimary cursor-pointer"
            >
              {copiedField === 'password' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              <span>{copiedField === 'password' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={() => handleCopy('all', fullSummary)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
        >
          {copiedField === 'all' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copiedField === 'all' ? 'Copied Summary' : 'Copy All Credentials'}</span>
        </button>

        <button
          type="button"
          onClick={onDone}
          className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer btn-brand"
        >
          Done
        </button>
      </div>
    </div>
  )
}
