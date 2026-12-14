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

/**
 * Shared Bento metric card used for both Admin Wallets and Business Stats.
 */
function AdminMetricCard({
  title,
  value,
  footerLabel,
  footerBadge,
  barWidthPct,
  variant = 'navy',
  icon: IconComponent,
  onClick,
}) {
  const tone = NYRO_LOGO_VARIANTS[variant] || NYRO_LOGO_VARIANTS.navy
  const Tag = onClick ? 'button' : 'div'

  return (
    <Tag
      {...(onClick ? { type: 'button', onClick } : {})}
      className={`relative overflow-hidden text-left border dark:border-borderDefault shadow-[0_2px_9px_rgba(50,80,140,0.04)] rounded-2xl p-4.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_22px_-8px_rgba(15,30,61,0.14)] group flex flex-col justify-between ${
        onClick ? 'cursor-pointer' : ''
      } ${tone.cardSurfaceClass}`}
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
            {title}
          </span>
          <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${tone.iconBoxClass}`}>
            <IconComponent className="w-4 h-4" />
          </span>
        </div>

        <div className="text-[20px] font-extrabold text-[#0F172A] dark:text-inkPrimary mt-3 tabular-nums tracking-tight">
          {value}
        </div>
      </div>

      <div className="relative z-10 mt-4">
        <div className="flex items-center justify-between text-xs gap-2">
          <span className="text-slate-400 dark:text-inkMuted font-medium">
            {footerLabel}
          </span>
          <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${tone.pillClass}`}>
            {footerBadge}
          </span>
        </div>

        <div className="h-1 w-full rounded-full bg-slate-200/70 dark:bg-slate-800 mt-3 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${Math.max(8, Math.min(100, Number(barWidthPct) || 0))}%`,
              background: tone.barGradient,
            }}
          />
        </div>
      </div>
    </Tag>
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

  const walletCards = [
    {
      id: 'main',
      title: 'Main Wallet',
      balance: formatInr(91802957.74),
      downline: formatInr(downlineMainTotal),
      percent: 59.3,
      variant: 'navy',
      icon: Wallet,
    },
    {
      id: 'settlement',
      title: 'Settlement Wallet',
      balance: formatInr(0),
      downline: formatInr(downlineSettlementTotal),
      percent: 70.5,
      variant: 'cobalt',
      icon: ShieldCheck,
    },
    {
      id: 'pg',
      title: 'PG Wallet',
      balance: formatInr(0),
      downline: formatInr(0),
      percent: 27.4,
      variant: 'orange',
      icon: CreditCard,
    },
    {
      id: 'aeps',
      title: 'AEPS Wallet',
      balance: formatInr(0),
      downline: formatInr(0),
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

      {/* 4 Wallet Cards in a Single Row matching Business Stats Cards */}
      <div className="rounded-[22px] border border-blue-100/80 bg-gradient-to-br from-[#F5F8FF] via-[#F0F4FF] to-[#EEF3FF] shadow-[0_6px_22px_rgba(72,111,190,0.08)] p-5 sm:p-6 dark:border-borderDefault dark:from-[#0F1E3D] dark:via-[#0F1E3D] dark:to-[#132447]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {walletCards.map((card) => (
            <AdminMetricCard
              key={card.id}
              title={card.title}
              value={card.balance}
              footerLabel="Downline"
              footerBadge={card.downline}
              barWidthPct={card.percent}
              variant={card.variant}
              icon={card.icon}
            />
          ))}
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
              {BUSINESS_STATS.map((stat) => (
                <AdminMetricCard
                  key={stat.id}
                  title={stat.label}
                  value={stat.amount}
                  footerLabel="Transactions"
                  footerBadge={stat.transactions}
                  barWidthPct={Math.max(8, Math.round((stat.numericAmount / maxRailVolume) * 100))}
                  variant={stat.variant}
                  icon={stat.icon}
                  onClick={() => navigate(stat.to)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
