import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  ArrowDownUp,
  Calendar,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Landmark,
  Layers,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useUsersQuery } from '../../hooks/queries/useUsersQuery'
import { PATHS } from '../../routes/paths'

const parseNumericWallet = (val) => {
  if (typeof val === 'number' && Number.isFinite(val)) return val
  const cleaned = String(val ?? '0').replace(/[^0-9.-]/g, '')
  const num = Number(cleaned)
  return Number.isFinite(num) ? num : 0
}

const formatInr = (val) =>
  `₹${Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const formatLedgerDate = () =>
  new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

const NYRO_LOGO_VARIANTS = {
  navy: {
    titleClass: 'text-[#0F1E3D] dark:text-slate-200',
    iconBoxClass: 'bg-[#EEF2FA] text-black border border-[#D8E1F2] dark:bg-subtle dark:text-white dark:border-borderDefault',
    pillClass: 'bg-[#EEF2FA] text-[#0F1E3D] border border-[#D8E1F2] dark:bg-subtle dark:text-slate-200 dark:border-borderDefault',
    downlineClass: 'text-[#0F1E3D] dark:text-slate-300',
    cardSurfaceClass: 'bg-gradient-to-br from-white via-white to-[#F2F5FC] dark:from-surface dark:via-surface dark:to-[#102042] border-[#DCE4F5] hover:border-[#0F1E3D]/40',
    ringColor: '#0F1E3D',
    barGradient: 'linear-gradient(90deg, #0F1E3D 0%, #2E489E 100%)',
    cornerOuter: '#2E489E',
    cornerInner: '#0F1E3D',
  },
  cobalt: {
    titleClass: 'text-[#2E489E] dark:text-blue-400',
    iconBoxClass: 'bg-[#EEF2FB] text-black border border-[#D6E0F7] dark:bg-subtle dark:text-white dark:border-borderDefault',
    pillClass: 'bg-[#EEF2FB] text-[#2E489E] border border-[#D6E0F7] dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
    downlineClass: 'text-[#2E489E] dark:text-blue-400',
    cardSurfaceClass: 'bg-gradient-to-br from-white via-white to-[#EFF4FD] dark:from-surface dark:via-surface dark:to-[#12224B] border-[#D8E2F8] hover:border-[#2E489E]/45',
    ringColor: '#2E489E',
    barGradient: 'linear-gradient(90deg, #2E489E 0%, #4E76E6 100%)',
    cornerOuter: '#0F1E3D',
    cornerInner: '#2E489E',
  },
  orange: {
    titleClass: 'text-[#C9451E] dark:text-orange-400',
    iconBoxClass: 'bg-[#FEF2EE] text-black border border-[#FADAD0] dark:bg-subtle dark:text-white dark:border-borderDefault',
    pillClass: 'bg-[#FEF2EE] text-[#C9451E] border border-[#FADAD0] dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30',
    downlineClass: 'text-[#D94D24] dark:text-orange-400',
    cardSurfaceClass: 'bg-gradient-to-br from-white via-white to-[#FFF5F2] dark:from-surface dark:via-surface dark:to-[#24161A] border-[#F8DCD3] hover:border-[#E6552B]/45',
    ringColor: '#E6552B',
    barGradient: 'linear-gradient(90deg, #E6552B 0%, #F27D57 100%)',
    cornerOuter: '#2E489E',
    cornerInner: '#E6552B',
  },
}

const BUSINESS_STATS = [
  {
    id: 'bbps',
    label: 'BBPS',
    numericAmount: 13030479.43,
    amount: '₹1,30,30,479.43',
    transactions: 365,
    variant: 'cobalt',
    icon: Activity,
    to: PATHS.ADMIN_MASTER_SERVICE,
  },
  {
    id: 'payout',
    label: 'Payout',
    numericAmount: 10449470.0,
    amount: '₹1,04,49,470.00',
    transactions: 308,
    variant: 'orange',
    icon: Landmark,
    to: PATHS.ADMIN_MASTER_SERVICE,
  },
  {
    id: 'fundreturn',
    label: 'FUNDRETURN',
    numericAmount: 199200.0,
    amount: '₹1,99,200.00',
    transactions: 2,
    variant: 'navy',
    icon: ArrowDownUp,
    to: PATHS.ADMIN_FUND_RETURN_REPORT,
  },
  {
    id: 'fundtransfer',
    label: 'FUNDTRANSFER',
    numericAmount: 500000.0,
    amount: '₹5,00,000.00',
    transactions: 1,
    variant: 'cobalt',
    icon: ArrowDownUp,
    to: PATHS.ADMIN_FUND_TRANSFER_REPORT,
  },
  {
    id: 'silver5',
    label: 'Silver 5',
    numericAmount: 5531827.0,
    amount: '₹55,31,827.00',
    transactions: 106,
    variant: 'navy',
    icon: ShoppingBag,
    to: PATHS.ADMIN_MASTER_SCHEME,
  },
  {
    id: 'premium6',
    label: 'Premium 6',
    numericAmount: 4299461.0,
    amount: '₹42,99,461.00',
    transactions: 119,
    variant: 'cobalt',
    icon: Layers,
    to: PATHS.ADMIN_MASTER_SCHEME,
  },
  {
    id: 'rupayupi',
    label: 'RUPAYUPI',
    numericAmount: 13400769.0,
    amount: '₹1,34,00,769.00',
    transactions: 252,
    variant: 'orange',
    icon: CreditCard,
    to: PATHS.ADMIN_FUND_RUPAY_PENDING,
  },
  {
    id: 'settlementtransfer',
    label: 'SETTLEMENTTRANSFER',
    numericAmount: 4965413.91,
    amount: '₹49,65,413.91',
    transactions: 31,
    variant: 'navy',
    icon: ShieldCheck,
    to: PATHS.ADMIN_MASTER_SETTLEMENT,
  },
]

function DonutGauge({ percent, color }) {
  const radius = 17
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0))
  const offset = circumference - (clamped / 100) * circumference

  return (
    <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
      <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          className="text-slate-200 dark:text-slate-700"
        />
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute text-[10px] font-extrabold text-[#0F172A] dark:text-inkPrimary tabular-nums">
        {percent}%
      </span>
    </div>
  )
}

/**
 * Admin Overview Dashboard (/admin/dashboard) for AD role.
 */
export default function AdminDashboardPage() {
  const navigate = useNavigate()
  const { data: users = [] } = useUsersQuery({ actorRole: 'AD' })
  const [statsExpanded, setStatsExpanded] = useState(true)

  const downlineMainTotal = useMemo(() => {
    const sum = users.reduce((acc, u) => acc + parseNumericWallet(u.walletBalance), 0)
    return sum > 0 ? sum : 6497617.37
  }, [users])

  const downlineSettlementTotal = useMemo(() => {
    const sum = users.reduce((acc, u) => acc + parseNumericWallet(u.settlementBalance), 0)
    return sum > 0 ? sum : 53879.16
  }, [users])

  const secondaryWallets = [
    {
      id: 'settlement',
      title: 'Settlement Wallet',
      balance: formatInr(0),
      downline: `Downline: ${formatInr(downlineSettlementTotal)}`,
      percent: 70.5,
      variant: 'navy',
      icon: ShieldCheck,
    },
    {
      id: 'pg',
      title: 'PG Wallet',
      balance: formatInr(0),
      downline: `Downline: ${formatInr(0)}`,
      percent: 27.4,
      variant: 'orange',
      icon: CreditCard,
    },
    {
      id: 'aeps',
      title: 'AEPS Wallet',
      balance: formatInr(0),
      downline: `Downline: ${formatInr(0)}`,
      percent: 27.4,
      variant: 'cobalt',
      icon: Landmark,
    },
  ]

  const maxRailVolume = useMemo(
    () => Math.max(...BUSINESS_STATS.map((item) => item.numericAmount), 1),
    [],
  )

  return (
    <section className="space-y-5">
      {/* Command Center Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              <span className="w-3.5 h-[2.5px] rounded-full bg-[#081B4B] dark:bg-blue-400" />
              <span className="w-2 h-[2.5px] rounded-full bg-[#EB5E28]" />
            </span>
            <span className="text-[10.5px] font-bold tracking-[0.16em] uppercase text-slate-400 dark:text-inkMuted">
              NYRO COMMAND CENTER
            </span>
          </div>
          <h1 className="text-[26px] font-extrabold text-[#081B4B] dark:text-white tracking-tight leading-tight">
            Dashboard
          </h1>
          <p className="text-[13px] text-slate-500 dark:text-inkMuted mt-0.5">
            Monitor network wallets and business volume across the platform.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start sm:self-auto text-xs font-semibold text-slate-700 dark:text-inkSecondary">
          <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-inkMuted" />
          <span>{formatLedgerDate()}</span>
        </div>
      </div>

      {/* Bento Wallet Overview: Hero Main Wallet + 3 Compact Stacked Wallets */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Hero Main Wallet Card */}
        <div
          className="xl:col-span-5 relative overflow-hidden rounded-[18px] p-6 text-white border border-[#1A3573]/70 flex flex-col justify-between min-h-[272px]"
          style={{
            background:
              'radial-gradient(95% 85% at 15% 15%, #102A63 0%, #0A1C46 58%, #071436 100%)',
            boxShadow: '0 16px 36px -12px rgba(7, 20, 54, 0.55)',
          }}
        >
          {/* Stepped 45deg geometric top-right corner layers + crisp orange triangle fold */}
          <svg
            aria-hidden="true"
            viewBox="0 0 180 180"
            className="absolute top-0 right-0 w-44 h-44 pointer-events-none"
            preserveAspectRatio="none"
          >
            {/* Outer cobalt diagonal band */}
            <polygon points="36,0 180,0 180,144" fill="#163578" fillOpacity="0.48" />
            {/* Middle deep navy diagonal band */}
            <polygon points="78,0 180,0 180,102" fill="#091940" fillOpacity="0.88" />
            {/* Signature vermilion orange corner fold */}
            <polygon points="122,0 180,0 180,58" fill="#EB5626" />
          </svg>

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/[0.07] border border-white/[0.12] flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5 text-[#C7D7F5]" />
              </div>
              <div>
                <h2 className="text-[15px] font-bold text-white leading-snug">Main Wallet</h2>
                <p className="text-[11.5px] text-[#8EA3CE]">Primary Platform Liquidity</p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3 flex-wrap">
              <span className="text-[28px] sm:text-[31px] font-extrabold text-white tabular-nums tracking-tight leading-none">
                {formatInr(91802957.74)}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#10B981]/18 border border-[#34D399]/30 text-[#4ADE80] text-xs font-bold tabular-nums">
                <TrendingUp className="w-3 h-3" />
                59.3%
              </span>
            </div>

            {/* Intraday Liquidity Flow Chart */}
            <div className="mt-5">
              <div className="flex items-center justify-between text-[11px] mb-2">
                <span className="text-[#8EA3CE] font-medium">Intraday Liquidity Flow</span>
                <span className="text-white/95 font-bold tabular-nums">
                  Peak: ₹9.18 Cr · 10:00 AM
                </span>
              </div>

              <svg
                viewBox="0 0 360 76"
                className="w-full h-[72px] overflow-visible"
                role="img"
                aria-label="Intraday liquidity flow trend peaking at 9.18 crore"
              >
                <defs>
                  <linearGradient id="nyroSplineStroke" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#60A5FA" />
                    <stop offset="55%" stopColor="#8EC0FF" />
                    <stop offset="76%" stopColor="#D67C6E" />
                    <stop offset="100%" stopColor="#EB5626" />
                  </linearGradient>
                  <linearGradient id="nyroSplineFillHoriz" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.18" />
                    <stop offset="65%" stopColor="#3B82F6" stopOpacity="0.20" />
                    <stop offset="100%" stopColor="#EB5626" stopOpacity="0.34" />
                  </linearGradient>
                  <linearGradient id="nyroSplineFadeVert" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                  </linearGradient>
                  <mask id="nyroSplineAreaMask">
                    <rect x="0" y="0" width="360" height="76" fill="url(#nyroSplineFadeVert)" />
                  </mask>
                </defs>

                {/* Faint horizontal dotted grid lines */}
                <line x1="0" y1="22" x2="360" y2="22" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="2 5" />
                <line x1="0" y1="44" x2="360" y2="44" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="2 5" />
                <line x1="0" y1="64" x2="360" y2="64" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="2 5" />

                {/* Vertical guide at Peak 10:00 AM marker */}
                <line
                  x1="286"
                  y1="14"
                  x2="286"
                  y2="72"
                  stroke="rgba(255,255,255,0.26)"
                  strokeWidth="1"
                  strokeDasharray="2.5 2.5"
                />

                {/* Blended Blue-to-Orange Area Fill */}
                <path
                  d="M 8 60 C 44 54, 62 49, 96 47 C 132 45, 152 36, 190 36 C 228 36, 250 28, 286 24 C 314 20, 336 16, 352 13 L 352 72 L 8 72 Z"
                  fill="url(#nyroSplineFillHoriz)"
                  mask="url(#nyroSplineAreaMask)"
                />

                {/* Smooth Blended Spline Curve */}
                <path
                  d="M 8 60 C 44 54, 62 49, 96 47 C 132 45, 152 36, 190 36 C 228 36, 250 28, 286 24 C 314 20, 336 16, 352 13"
                  fill="none"
                  stroke="url(#nyroSplineStroke)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />

                {/* Milestone nodes */}
                <circle cx="8" cy="60" r="3" fill="#60A5FA" />
                <circle cx="96" cy="47" r="3.2" fill="#0B1E4C" stroke="#7BB5FF" strokeWidth="1.8" />
                <circle cx="190" cy="36" r="3.2" fill="#0B1E4C" stroke="#92C1FF" strokeWidth="1.8" />

                {/* Highlighted Peak 10:00 AM glowing dot */}
                <circle cx="286" cy="24" r="8" fill="#EB5626" fillOpacity="0.28" />
                <circle cx="286" cy="24" r="4.6" fill="#EB5626" />
                <circle cx="286" cy="24" r="2.2" fill="#FFFFFF" />

                {/* End Peak Solid Orange Dot with Crisp White Ring */}
                <circle cx="352" cy="13" r="4.5" fill="#EB5626" stroke="#FFFFFF" strokeWidth="2" />
              </svg>
            </div>
          </div>

          <div className="relative z-10 mt-2 pt-3 border-t border-white/[0.1] flex items-center justify-between text-xs">
            <span className="text-[#94A8D1] font-medium">Downline</span>
            <span className="text-[13px] font-bold text-white tabular-nums">
              {formatInr(downlineMainTotal)}
            </span>
          </div>
        </div>

        {/* Right Stack: 3 Horizontal Wallet Cards with Donut Progress Rings */}
        <div className="xl:col-span-7 flex flex-col justify-between gap-3.5">
          {secondaryWallets.map((card) => {
            const IconComponent = card.icon
            const tone = NYRO_LOGO_VARIANTS[card.variant]
            return (
              <div
                key={card.id}
                className={`relative overflow-hidden flex-1 border dark:border-borderDefault rounded-2xl px-5 py-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_22px_-8px_rgba(15,30,61,0.14)] flex items-center justify-between gap-4 ${tone.cardSurfaceClass}`}
              >
                {/* NYRO Logo Corner Fold Effect */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 60 60"
                  className="absolute top-0 right-0 w-9 h-9 pointer-events-none"
                  preserveAspectRatio="none"
                >
                  <polygon points="12,0 60,0 60,48" fill={tone.cornerOuter} fillOpacity="0.08" />
                  <polygon points="34,0 60,0 60,26" fill={tone.cornerInner} fillOpacity="0.85" />
                </svg>

                <div className="relative z-10 flex items-center gap-4 min-w-0">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${tone.iconBoxClass}`}>
                    <IconComponent className="w-5 h-5" />
                  </div>

                  <div className="min-w-0">
                    <span className={`block text-[14px] font-bold ${tone.titleClass}`}>
                      {card.title}
                    </span>

                    <div className="flex items-baseline gap-2.5 mt-1 flex-wrap">
                      <span className="text-[19px] font-extrabold text-[#0F172A] dark:text-inkPrimary tabular-nums tracking-tight">
                        {card.balance}
                      </span>
                      <span className={`text-[12px] font-semibold tabular-nums ${tone.downlineClass}`}>
                        {card.downline}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="relative z-10">
                  <DonutGauge percent={card.percent} color={tone.ringColor} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Collapsible Business Stats Section */}
      <div className="rounded-[22px] border border-blue-100/80 bg-gradient-to-br from-[#F5F8FF] via-[#F0F4FF] to-[#EEF3FF] shadow-[0_6px_22px_rgba(72,111,190,0.08)] overflow-hidden dark:border-borderDefault dark:from-[#0F1E3D] dark:via-[#0F1E3D] dark:to-[#132447]">
        <button
          type="button"
          onClick={() => setStatsExpanded((prev) => !prev)}
          aria-expanded={statsExpanded}
          aria-label="Toggle Business Stats"
          className="w-full px-6 py-4.5 border-b border-blue-100/80 dark:border-borderSubtle flex items-center justify-between text-left hover:bg-blue-100/30 dark:hover:bg-white/5 transition-colors cursor-pointer"
        >
          <div>
            <h2 className="text-[16px] font-bold text-[#081B4B] dark:text-inkPrimary">
              Business Stats
            </h2>
            <p className="text-[12.5px] text-slate-500 dark:text-inkMuted mt-0.5">
              Service rail volumes and fund transfer activity across the platform.
            </p>
          </div>

          {statsExpanded ? (
            <ChevronUp className="w-4 h-4 text-inkSecondary shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-inkSecondary shrink-0" />
          )}
        </button>

        {statsExpanded && (
          <div className="p-5 sm:p-6">
            {/* Service Rail Bento Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {BUSINESS_STATS.map((stat) => {
                const IconComponent = stat.icon
                const tone = NYRO_LOGO_VARIANTS[stat.variant]
                const barWidthPct = Math.max(8, Math.round((stat.numericAmount / maxRailVolume) * 100))

                return (
                  <button
                    key={stat.id}
                    type="button"
                    onClick={() => navigate(stat.to)}
                    className={`relative overflow-hidden text-left border dark:border-borderDefault shadow-[0_2px_9px_rgba(50,80,140,0.04)] rounded-2xl p-4.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_22px_-8px_rgba(15,30,61,0.14)] cursor-pointer group flex flex-col justify-between ${tone.cardSurfaceClass}`}
                  >
                    {/* NYRO Logo Corner Fold Effect */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 48 48"
                      className="absolute top-0 right-0 w-7 h-7 pointer-events-none"
                      preserveAspectRatio="none"
                    >
                      <polygon points="8,0 48,0 48,40" fill={tone.cornerOuter} fillOpacity="0.08" />
                      <polygon points="28,0 48,0 48,20" fill={tone.cornerInner} fillOpacity="0.82" />
                    </svg>

                    <div className="relative z-10">
                      <div className="flex items-start justify-between gap-2">
                        <span className={`text-[12.5px] font-bold tracking-tight ${tone.titleClass}`}>
                          {stat.label}
                        </span>
                        <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${tone.iconBoxClass}`}>
                          <IconComponent className="w-4 h-4" />
                        </span>
                      </div>

                      <div className="text-[20px] font-extrabold text-[#0F172A] dark:text-inkPrimary mt-3 tabular-nums tracking-tight">
                        {stat.amount}
                      </div>
                    </div>

                    <div className="relative z-10 mt-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400 dark:text-inkMuted font-medium">
                          Transactions
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${tone.pillClass}`}>
                          {stat.transactions}
                        </span>
                      </div>

                      <div className="h-1 w-full rounded-full bg-slate-200/70 dark:bg-slate-800 mt-3 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${barWidthPct}%`,
                            background: tone.barGradient,
                          }}
                        />
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
