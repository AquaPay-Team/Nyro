import { useEffect, useState } from 'react'
import Icon from '../../components/common/Icon'
import ErrorBoundary from '../../components/common/ErrorBoundary'
import { BalanceCardsSkeleton } from '../../components/common/SkeletonLoaders'
import { useBalancesQuery } from '../../hooks/queries/useTransactionsQuery'
import { usePortalServices } from '../../hooks/usePortalServices'
import { defaultBalances } from '../../data/dashboardData'

const CARD_THEMES = {
  main: {
    accentColor: '#2E489E',
    style: {
      background:
        'radial-gradient(110% 110% at 85% 15%, rgba(46, 72, 158, 0.45) 0%, transparent 65%), linear-gradient(145deg, #091325 0%, #0F1E3D 50%, #152A55 100%)',
      border: '1px solid rgba(255, 255, 255, 0.12)',
      boxShadow: '0 16px 36px -10px rgba(15, 30, 61, 0.5)',
    },
    ringColor1: 'border-white/[0.08]',
    ringColor2: 'border-white/[0.05]',
    primaryLabel: 'Add Funds',
  },
  settlement: {
    accentColor: '#2E489E',
    style: {
      background:
        'radial-gradient(115% 115% at 85% 85%, rgba(86, 130, 245, 0.42) 0%, transparent 60%), linear-gradient(145deg, #132E74 0%, #1E44A5 55%, #2B57CC 100%)',
      border: '1px solid rgba(255, 255, 255, 0.16)',
      boxShadow: '0 16px 36px -10px rgba(30, 68, 165, 0.45)',
    },
    ringColor1: 'border-white/[0.09]',
    ringColor2: 'border-white/[0.06]',
    primaryLabel: 'Settle Now',
  },
  upi: {
    accentColor: '#E6552B',
    style: {
      background:
        'radial-gradient(115% 115% at 90% 90%, rgba(230, 85, 43, 0.55) 0%, rgba(160, 55, 35, 0.25) 45%, transparent 70%), linear-gradient(145deg, #1B1520 0%, #2E1B24 45%, #6B291E 100%)',
      border: '1px solid rgba(255, 255, 255, 0.12)',
      boxShadow: '0 16px 36px -10px rgba(107, 41, 30, 0.45)',
    },
    ringColor1: 'border-white/[0.09]',
    ringColor2: 'border-white/[0.06]',
    primaryLabel: 'Load',
  },
}

export default function BalanceCards({ onAction, onTransfer, onShowToast }) {
  const { data: balances = defaultBalances, isLoading, refetch } = useBalancesQuery()
  const { isPortalServiceEnabled } = usePortalServices()
  const [hiddenMap, setHiddenMap] = useState({})
  const addMoneyEnabled = isPortalServiceEnabled('addmoney')
  const payoutEnabled = isPortalServiceEnabled('upipayout')

  useEffect(() => {
    const handleWalletUpdated = () => {
      refetch?.()
    }
    window.addEventListener('nyro:wallet-updated', handleWalletUpdated)
    window.addEventListener('storage', handleWalletUpdated)
    return () => {
      window.removeEventListener('nyro:wallet-updated', handleWalletUpdated)
      window.removeEventListener('storage', handleWalletUpdated)
    }
  }, [refetch])

  const toggleMask = (id) => {
    setHiddenMap((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  if (isLoading) {
    return <BalanceCardsSkeleton />
  }

  const activeBalances = balances && balances.length > 0 ? balances : defaultBalances

  return (
    <section
      aria-label="Account Balances"
      style={{
        fontFamily:
          "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {activeBalances.map((card) => {
          const isHidden = Boolean(hiddenMap[card.id])
          const theme = CARD_THEMES[card.id] || CARD_THEMES.main

          return (
            <ErrorBoundary
              key={card.id}
              name={`BalanceCard-${card.id}`}
              fallback={
                <div className="rounded-2xl border border-white/10 bg-[#0F1E3D] p-5 flex flex-col justify-between min-h-[195px] shadow-sm text-center text-white">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    {card.label}
                  </div>
                  <div className="text-xs text-slate-400">This card is temporarily unavailable.</div>
                  <div className="text-[11px] text-slate-500">All other cards and features remain active.</div>
                </div>
              }
            >
              <div
                style={theme.style}
                className="relative overflow-hidden rounded-2xl p-5 flex flex-col justify-between min-h-[195px] text-white transition-all duration-300 hover:-translate-y-0.5 group"
              >
                {/* Concentric Decorative Circular Lines */}
                <div
                  className={`pointer-events-none absolute -right-16 -bottom-16 w-60 h-60 rounded-full border ${theme.ringColor1} transition-transform duration-500 group-hover:scale-105`}
                />
                <div
                  className={`pointer-events-none absolute -right-6 -bottom-6 w-44 h-44 rounded-full border ${theme.ringColor2} transition-transform duration-500 group-hover:scale-105`}
                />

                {/* Subtle Right Watermark with continuous ambient float effect */}
                <span
                  className={`pointer-events-none absolute right-4 top-1/2 opacity-[0.14] text-white transition-all duration-500 group-hover:scale-110 group-hover:opacity-25 ${
                    card.id === 'upi' ? 'animate-watermark-shift' : 'animate-watermark-float'
                  }`}
                >
                  {card.id === 'upi' ? (
                    <svg className="w-16 h-16" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M5 4l10 8-10 8V4zm9 0l8 8-8 8V4z" />
                    </svg>
                  ) : (
                    <Icon name={card.icon || 'wallet'} size={56} strokeWidth={1.5} />
                  )}
                </span>

                {/* Top Header Row */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-white shrink-0 shadow-xs backdrop-blur-xs transition-all duration-300 group-hover:scale-110 group-hover:-rotate-3">
                      <Icon
                        name={card.icon || 'wallet'}
                        size={18}
                        strokeWidth={2}
                        className="transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>

                    <div className="min-w-0 flex items-center gap-2">
                      <span className="text-xs font-extrabold tracking-wider uppercase text-white truncate">
                        {card.label}
                      </span>
                    </div>
                  </div>

                  {card.id === 'upi' && (
                    <span
                      className="size-8 rounded-full bg-white/10 border border-white/15 text-emerald-400 flex items-center justify-center shrink-0 shadow-xs backdrop-blur-xs transition-transform duration-300 group-hover:scale-110"
                      title="UPI Assured Gateway"
                    >
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        <path d="M9 12l2 2 4-4" />
                      </svg>
                    </span>
                  )}
                </div>

                {/* Middle Balance Section */}
                <div className="relative z-10 mt-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-white/75">
                    <span>Total Available Balance</span>
                    <button
                      type="button"
                      onClick={() => toggleMask(card.id)}
                      className="text-white/60 hover:text-white p-0.5 cursor-pointer transition-colors"
                      aria-label={isHidden ? 'Show balance' : 'Hide balance'}
                    >
                      <Icon name={isHidden ? 'eyeOff' : 'eye'} size={13} strokeWidth={2} />
                    </button>
                  </div>

                  <div className="flex items-baseline gap-2.5 mt-0.5 flex-wrap">
                    <div className="text-[2rem] font-black tracking-tight text-white tabular-nums leading-[1.1]">
                      {isHidden ? '₹ ••••••' : card.value}
                    </div>
                  </div>
                </div>

                {/* Bottom Action Buttons Row - Only on Main Balance Card (No download button) */}
                {card.id === 'main' && (
                  <div className="relative z-10 flex items-center gap-2 mt-4 pt-3 border-t border-white/10">
                    <button
                      type="button"
                      disabled={!addMoneyEnabled}
                      title={!addMoneyEnabled ? 'Add Money is turned off in Service Manager' : undefined}
                      onClick={() =>
                        onAction
                          ? onAction(card)
                          : onShowToast?.(`Opening ${card.primaryAction || 'Add'}...`)
                      }
                      className="flex-1 h-9 rounded-xl bg-white hover:bg-slate-100 text-slate-900 text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <span>+ {card.primaryAction || theme.primaryLabel}</span>
                    </button>

                    <button
                      type="button"
                      disabled={!payoutEnabled}
                      title={!payoutEnabled ? 'Payout is turned off in Service Manager' : undefined}
                      onClick={() =>
                        onTransfer
                          ? onTransfer(card)
                          : onShowToast?.(`Initiating Transfer from ${card.label}`)
                      }
                      className="flex-1 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold flex items-center justify-center gap-1.5 backdrop-blur-xs transition-all cursor-pointer active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <svg className="w-3.5 h-3.5 rotate-45" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                      </svg>
                      <span>Transfer</span>
                    </button>
                  </div>
                )}
              </div>
            </ErrorBoundary>
          )
        })}
      </div>
    </section>
  )
}
