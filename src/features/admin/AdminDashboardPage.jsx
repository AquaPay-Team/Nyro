import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  ArrowDownUp,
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

const BUSINESS_STATS = [
  {
    id: 'bbps',
    label: 'BBPS',
    amount: '₹ 1,30,30,479.43',
    transactions: 365,
    icon: Activity,
    to: PATHS.ADMIN_MASTER_SERVICE,
  },
  {
    id: 'payout',
    label: 'Payout',
    amount: '₹ 1,04,49,470.00',
    transactions: 308,
    icon: Landmark,
    to: PATHS.ADMIN_MASTER_SERVICE,
  },
  {
    id: 'fundreturn',
    label: 'FUNDRETURN',
    amount: '₹ 1,99,200.00',
    transactions: 2,
    icon: ArrowDownUp,
    to: PATHS.ADMIN_FUND_RETURN_REPORT,
  },
  {
    id: 'fundtransfer',
    label: 'FUNDTRANSFER',
    amount: '₹ 5,00,000.00',
    transactions: 1,
    icon: ArrowDownUp,
    to: PATHS.ADMIN_FUND_TRANSFER_REPORT,
  },
  {
    id: 'silver5',
    label: 'Silver 5',
    amount: '₹ 55,31,827.00',
    transactions: 106,
    icon: ShoppingBag,
    to: PATHS.ADMIN_MASTER_SCHEME,
  },
  {
    id: 'premium6',
    label: 'Premium 6',
    amount: '₹ 42,99,461.00',
    transactions: 119,
    icon: Layers,
    to: PATHS.ADMIN_MASTER_SCHEME,
  },
  {
    id: 'rupayupi',
    label: 'RUPAYUPI',
    amount: '₹ 1,34,00,769.00',
    transactions: 252,
    icon: CreditCard,
    to: PATHS.ADMIN_FUND_RUPAY_PENDING,
  },
  {
    id: 'settlementtransfer',
    label: 'SETTLEMENTTRANSFER',
    amount: '₹ 49,65,413.91',
    transactions: 31,
    icon: ShieldCheck,
    to: PATHS.ADMIN_MASTER_SETTLEMENT,
  },
]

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
      downline: `Downline: ${formatInr(downlineMainTotal)}`,
      trend: '59.3%',
      tone: 'brand',
      icon: Wallet,
    },
    {
      id: 'settlement',
      title: 'Settlement Wallet',
      balance: formatInr(0),
      downline: `Downline: ${formatInr(downlineSettlementTotal)}`,
      trend: '70.5%',
      tone: 'emerald',
      icon: ShieldCheck,
    },
    {
      id: 'pg',
      title: 'PG Wallet',
      balance: formatInr(0),
      downline: `Downline: ${formatInr(0)}`,
      trend: '27.4%',
      tone: 'amber',
      icon: CreditCard,
    },
    {
      id: 'aeps',
      title: 'AEPS Wallet',
      balance: formatInr(0),
      downline: `Downline: ${formatInr(0)}`,
      trend: '27.4%',
      tone: 'amber',
      icon: Landmark,
    },
  ]

  return (
    <section className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-[22px] font-bold text-inkPrimary tracking-tight">Dashboard</h1>
        <p className="text-[13px] text-inkMuted mt-0.5">
          Monitor network wallets and business volume across the platform.
        </p>
      </div>

      {/* 4 Wallet Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {walletCards.map((card) => {
          const IconComponent = card.icon
          const badgeClass =
            card.tone === 'amber'
              ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
              : card.tone === 'emerald'
                ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                : 'bg-brand/12 text-brand'
          const downlineClass =
            card.tone === 'amber'
              ? 'text-amber-600 dark:text-amber-400'
              : 'text-brand'

          return (
            <div
              key={card.id}
              className="relative overflow-hidden bg-surface border border-borderDefault rounded-2xl p-5 shadow-xs hover:border-brand/35 transition-colors"
            >
              <IconComponent
                aria-hidden="true"
                className="w-16 h-16 text-inkMuted opacity-[0.07] absolute -right-2 -bottom-2 pointer-events-none"
              />
              <span className="text-xs font-medium text-inkMuted">{card.title}</span>

              <div className="flex items-center gap-2.5 mt-1.5 flex-wrap">
                <span className="text-[22px] font-bold text-inkPrimary tabular-nums tracking-tight">
                  {card.balance}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold tabular-nums ${badgeClass}`}
                >
                  <TrendingUp className="w-3 h-3" />
                  {card.trend}
                </span>
              </div>

              <p className={`text-xs font-semibold mt-2.5 tabular-nums ${downlineClass}`}>
                {card.downline}
              </p>
            </div>
          )
        })}
      </div>

      {/* Collapsible Business Stats Section */}
      <div className="bg-surface border border-borderDefault rounded-2xl shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setStatsExpanded((prev) => !prev)}
          aria-expanded={statsExpanded}
          aria-label="Toggle Business Stats"
          className="w-full px-6 py-4 flex items-center justify-between text-left border-b border-borderSubtle hover:bg-subtle/40 transition-colors cursor-pointer"
        >
          <div>
            <h2 className="text-[15.5px] font-bold text-inkPrimary">Business Stats</h2>
            <p className="text-[12px] text-inkMuted mt-0.5">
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
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {BUSINESS_STATS.map((stat) => {
              const IconComponent = stat.icon
              return (
                <button
                  key={stat.id}
                  type="button"
                  onClick={() => navigate(stat.to)}
                  className="relative overflow-hidden text-left bg-subtle/40 dark:bg-subtle/25 border border-borderDefault hover:border-brand/45 rounded-xl p-4 transition-colors cursor-pointer group"
                >
                  <IconComponent
                    aria-hidden="true"
                    className="w-14 h-14 text-inkMuted opacity-[0.07] group-hover:opacity-[0.12] transition-opacity absolute right-2 top-2 pointer-events-none"
                  />

                  <span className="block text-xs font-semibold text-inkSecondary">
                    {stat.label}
                  </span>

                  <div className="text-[20px] font-bold text-inkPrimary mt-2.5 tabular-nums tracking-tight">
                    {stat.amount}
                  </div>

                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-borderSubtle text-xs">
                    <span className="text-inkMuted">Transactions</span>
                    <span className="font-bold text-brand tabular-nums">
                      {stat.transactions}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
