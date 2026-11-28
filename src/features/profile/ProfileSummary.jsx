import { useState } from 'react'
import Icon from '../../components/common/Icon'
import Avatar from '../../components/common/Avatar'
import { useAuth } from '../../hooks/useAuth'

const rupees = (n) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2 })

const Chip = ({ tone, children }) => (
  <span
    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${
      tone === 'pos' ? 'bg-pos/12 text-pos' : 'bg-accent-soft text-accent'
    }`}
  >
    {children}
  </span>
)

const Section = ({ title, aside, children }) => (
  <div className="border-t border-line px-5 py-4">
    <div className="mb-3 flex items-center justify-between">
      <h3 className="m-0 text-xs font-semibold tracking-wider text-muted uppercase">{title}</h3>
      {aside}
    </div>
    {children}
  </div>
)

const iconBox = 'flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent'
const smallBtn =
  'flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-muted hover:bg-bg hover:text-ink'

export default function ProfileSummary({ data }) {
  const { user: authUser } = useAuth()
  const user = authUser || data || {}
  const [showAadhaar, setShowAadhaar] = useState(false)
  const [copied, setCopied] = useState(false)

  const copyPan = async () => {
    try {
      await navigator.clipboard.writeText(user.pan)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard unavailable */
    }
  }

  const address = [data.street, data.city, data.state].filter(Boolean).join(', ') + (data.pincode ? ` - ${data.pincode}` : '')
  const last4 = user.aadhaar.slice(-4)
  const aadhaar = showAadhaar ? user.aadhaar.replace(/(\d{4})(?=\d)/g, '$1 ') : `•••• •••• ${last4}`

  return (
    <aside className="self-start overflow-hidden rounded-2xl border border-line bg-panel lg:sticky lg:top-6">
      <div className="h-20 bg-linear-to-r from-c1 via-c2 to-c3" aria-hidden="true" />

      <div className="px-5 pb-5">
        <div className="relative -mt-9 w-fit">
          <Avatar name={data.name} src={data.avatar} size={72} className="ring-4 ring-panel" />
          <span className="absolute right-0 bottom-0 size-4 rounded-full bg-pos ring-2 ring-panel" title="Online" />
        </div>

        <div className="mt-3 flex items-center gap-2">
          <h2 className="m-0 text-lg font-bold">{data.name}</h2>
          <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-pos text-bg" title="KYC verified">
            <Icon name="check" size={10} strokeWidth={3.5} />
          </span>
        </div>
        <div className="mt-0.5 truncate text-[13px] text-muted" title={data.email}>
          {data.email}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span className="rounded-md bg-bg px-2 py-0.5 text-[11px] font-semibold">{user.role}</span>
          <span className="font-mono text-[11px] text-muted">ID #{user.id}</span>
        </div>
      </div>

      <Section title="Business entity">
        <div className="flex flex-col gap-3.5">
          <div className="flex items-center gap-3">
            <span className={iconBox}><Icon name="store" size={17} /></span>
            <div className="min-w-0">
              <div className="text-xs text-muted">Store name</div>
              <div className="truncate text-sm font-semibold">{data.shop}</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className={iconBox}><Icon name="pin" size={17} /></span>
            <div className="min-w-0">
              <div className="text-xs text-muted">Registered address</div>
              <div className="text-sm font-semibold">{address}</div>
            </div>
          </div>
        </div>
      </Section>

      <Section
        title="KYC & compliance"
        aside={
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-pos">
            <Icon name="check" size={13} strokeWidth={2.5} />
            {user.kycPercent}% complete
          </span>
        }
      >
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-bg" aria-hidden="true">
          <span className="block h-full rounded-full bg-pos" style={{ width: `${user.kycPercent}%` }} />
        </div>
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[13px] text-muted">PAN</span>
              <Chip tone="pos">VERIFIED</Chip>
            </div>
            <div className="flex items-center">
              <span className="font-mono text-[13px] font-medium">{user.pan}</span>
              <button className={smallBtn} onClick={copyPan} aria-label={copied ? 'PAN copied' : 'Copy PAN'}>
                <Icon name={copied ? 'check' : 'copy'} size={15} />
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[13px] text-muted">Aadhaar</span>
              <Chip>LINKED</Chip>
            </div>
            <div className="flex items-center">
              <span className="font-mono text-[13px] font-medium">{aadhaar}</span>
              <button
                className={smallBtn}
                onClick={() => setShowAadhaar((v) => !v)}
                aria-label={showAadhaar ? 'Hide Aadhaar number' : 'Show Aadhaar number'}
              >
                <Icon name={showAadhaar ? 'eyeOff' : 'eye'} size={15} />
              </button>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Account">
        <dl className="m-0 flex flex-col gap-2.5 text-[13px]">
          <div className="flex items-center justify-between">
            <dt className="text-muted">Daily load limit</dt>
            <dd className="m-0 font-bold">{rupees(user.dailyLimit)}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted">Direct contact</dt>
            <dd className="m-0">
              <a href={`tel:+91${data.phone}`} className="inline-flex items-center gap-1.5 font-semibold text-accent no-underline hover:underline">
                <Icon name="call" size={14} />
                (+91) {data.phone}
              </a>
            </dd>
          </div>
        </dl>
      </Section>
    </aside>
  )
}
