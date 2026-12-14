import { useEffect, useMemo, useState } from 'react'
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
import { adminPortalService } from '../../services/admin/adminPortalService'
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

const STAT_ICON_MAP = {
  activity: Activity,
  landmark: Landmark,
  arrowDownUp: ArrowDownUp,
  shoppingBag: ShoppingBag,
  layers: Layers,
  creditCard: CreditCard,
  shieldCheck: ShieldCheck,
  wallet: Wallet,
}

const STAT_ROUTE_MAP = {
  bbps: PATHS.ADMIN_MASTER_SERVICE,
  payout: PATHS.ADMIN_MASTER_SERVICE,
  fundreturn: PATHS.ADMIN_FUND_RETURN_REPORT,
  fundtransfer: PATHS.ADMIN_FUND_TRANSFER_REPORT,
  rupayupi: PATHS.ADMIN_FUND_RUPAY_PENDING,
  settlementtransfer: PATHS.ADMIN_MASTER_SETTLEMENT,
}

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
  const [dashboardData, setDashboardData] = useState({ wallets: {}, businessStats: [] })

  useEffect(() => {
    let active = true
    adminPortalService
      .getDashboardStats()
      .then((res) => {
        if (!active || !res) return
        setDashboardData({
          wallets: res.wallets || {},
          businessStats: Array.isArray(res.businessStats) ? res.businessStats : [],
        })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const downlineMainTotal = useMemo(() => {
    return users.reduce((acc, u) => acc + parseNumericWallet(u.walletBalance), 0)
  }, [users])

  const downlineSettlementTotal = useMemo(() => {
    return users.reduce((acc, u) => acc + parseNumericWallet(u.settlementBalance), 0)
  }, [users])

  const wallets = dashboardData.wallets || {}

  const walletCards = [
    {
      id: 'main',
      title: 'Main Wallet',
      balance: formatInr(wallets.mainBalance ?? 0),
      downline: formatInr(wallets.downlineMainBalance ?? downlineMainTotal),
      percent: Number(wallets.mainPercent ?? 0),
      variant: 'navy',
      icon: Wallet,
    },
    {
      id: 'settlement',
      title: 'Settlement Wallet',
      balance: formatInr(wallets.settlementBalance ?? 0),
      downline: formatInr(wallets.downlineSettlementBalance ?? downlineSettlementTotal),
      percent: Number(wallets.settlementPercent ?? 0),
      variant: 'cobalt',
      icon: ShieldCheck,
    },
    {
      id: 'pg',
      title: 'PG Wallet',
      balance: formatInr(wallets.pgBalance ?? 0),
      downline: formatInr(wallets.downlinePgBalance ?? 0),
      percent: Number(wallets.pgPercent ?? 0),
      variant: 'orange',
      icon: CreditCard,
    },
    {
      id: 'aeps',
      title: 'AEPS Wallet',
      balance: formatInr(wallets.aepsBalance ?? 0),
      downline: formatInr(wallets.downlineAepsBalance ?? 0),
      percent: Number(wallets.aepsPercent ?? 0),
      variant: 'cobalt',
      icon: Landmark,
    },
  ]

  const businessStats = useMemo(
    () =>
      (dashboardData.businessStats || []).map((stat, idx) => ({
        ...stat,
        id: stat.id || `stat-${idx}`,
        numericAmount: Number(stat.numericAmount ?? parseNumericWallet(stat.amount)),
        amount: typeof stat.amount === 'number' ? formatInr(stat.amount) : stat.amount || formatInr(0),
        transactions: Number(stat.transactions ?? 0),
        variant: stat.variant || 'cobalt',
        icon: STAT_ICON_MAP[stat.icon] || Activity,
        to: stat.to || STAT_ROUTE_MAP[String(stat.id || '').toLowerCase()] || PATHS.ADMIN_MASTER_SERVICE,
      })),
    [dashboardData.businessStats],
  )

  const maxRailVolume = useMemo(
    () => Math.max(...businessStats.map((item) => item.numericAmount), 1),
    [businessStats],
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
            {businessStats.length === 0 ? (
              <div className="rounded-xl border border-dashed border-blue-200/80 dark:border-borderDefault bg-white/70 dark:bg-surface/60 p-8 text-center">
                <p className="text-sm font-semibold text-inkPrimary">No Business Stats Available Yet</p>
                <p className="text-xs text-inkMuted mt-1">
                  Platform service rail volumes will appear automatically once transactions settle via backend.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {businessStats.map((stat) => (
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
            )}
          </div>
        )}
      </div>
    </section>
  )
}
