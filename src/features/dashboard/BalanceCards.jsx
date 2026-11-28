import { useState, useEffect } from 'react'
import Icon from '../../components/common/Icon'
import ErrorBoundary from '../../components/common/ErrorBoundary'
import { BalanceCardsSkeleton } from '../../components/common/SkeletonLoaders'
import { walletService } from '../../services/wallet/walletService'
import { defaultBalances } from '../../data/dashboardData'

export default function BalanceCards({ onAction, onTransfer, onShowToast }) {
  const [balances, setBalances] = useState(defaultBalances)
  const [isLoading, setIsLoading] = useState(false)
  const [hiddenMap, setHiddenMap] = useState({})

  useEffect(() => {
    let isMounted = true
    walletService
      .getBalances()
      .then((data) => {
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setBalances(data)
        }
      })
      .catch(() => {})
    return () => {
      isMounted = false
    }
  }, [])

  const toggleMask = (id) => {
    setHiddenMap((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  if (isLoading) {
    return <BalanceCardsSkeleton />
  }

  const activeBalances = balances && balances.length > 0 ? balances : defaultBalances

  return (
    <section aria-label="Account Balances" data-card-theme="signature">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {activeBalances.map((card) => {
          const isHidden = Boolean(hiddenMap[card.id])
          const themeClass =
            card.id === 'main'
              ? 'balance-card-main'
              : card.id === 'settlement'
              ? 'balance-card-settlement'
              : 'balance-card-upi'

          return (
            <ErrorBoundary
              key={card.id}
              name={`BalanceCard-${card.id}`}
              fallback={
                <div className="rounded-2xl border border-borderDefault bg-surface p-5 flex flex-col justify-between min-h-[185px] shadow-sm text-center">
                  <div className="text-xs font-bold uppercase tracking-wider text-inkMuted">{card.label}</div>
                  <div className="text-xs text-inkMuted">This card is temporarily unavailable.</div>
                  <div className="text-[11px] text-inkMuted">All other cards and features remain active.</div>
                </div>
              }
            >
              <div
                className={`bal-card ${themeClass} ${card.cardClass || ''} relative overflow-hidden rounded-2xl p-5 flex flex-col justify-between min-h-[185px] text-white hover:scale-[1.01] transition-all duration-300 group`}
              >
                {/* Subtle Right Watermark with continuous ambient float effect (works without hover) */}
                <span className={`pointer-events-none absolute right-5 top-1/2 text-white transition-opacity duration-300 ${
                  card.id === 'upi' ? 'animate-watermark-shift' : 'animate-watermark-float'
                }`}>
                  {card.id === 'upi' ? (
                    <svg className="w-16 h-16" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M5 4l10 8-10 8V4zm9 0l8 8-8 8V4z" />
                    </svg>
                  ) : (
                    <Icon name={card.icon || 'wallet'} size={56} strokeWidth={1.6} />
                  )}
                </span>

                {/* Top Header Row */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`size-10 rounded-xl ${card.iconBg || 'bg-white/12 border-white/20'} border backdrop-blur-xs flex items-center justify-center text-white shrink-0 shadow-xs`}>
                      <Icon name={card.icon || 'wallet'} size={18} strokeWidth={1.9} />
                    </div>

                    <div className="min-w-0 flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold tracking-wider uppercase text-white">
                        {card.label}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/12 border border-white/15 px-2 py-0.5 text-[0.6875rem] font-bold tracking-wide text-white">
                        <span className="size-1.5 rounded-full bg-emerald-400" />
                        LIVE
                      </span>
                    </div>
                  </div>

                  {card.id === 'upi' ? (
                    <span className="size-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-emerald-400 shrink-0">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        <path d="M9 12l2 2 4-4" />
                      </svg>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onShowToast?.(`Options for ${card.label}`)}
                      aria-label={`${card.label} options`}
                      className="size-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white/80 hover:text-white shrink-0 transition-colors cursor-pointer"
                    >
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="5" cy="12" r="1.75" />
                        <circle cx="12" cy="12" r="1.75" />
                        <circle cx="19" cy="12" r="1.75" />
                      </svg>
                    </button>
                  )}
                </div>

                {/* Middle Balance Section */}
                <div className="relative z-10 mt-3.5">
                  <div className="flex items-center gap-1.5 text-[0.8125rem] font-medium text-white/80">
                    <span>Total Available Balance</span>
                    <button
                      type="button"
                      onClick={() => toggleMask(card.id)}
                      className="text-white/70 hover:text-white p-0.5 cursor-pointer transition-colors"
                      aria-label={isHidden ? 'Show balance' : 'Hide balance'}
                    >
                      <Icon name={isHidden ? 'eyeOff' : 'eye'} size={13} strokeWidth={2} />
                    </button>
                  </div>

                  <div className="text-[2.125rem] font-bold tracking-tight tabular-nums leading-[1.1] mt-0.5">
                    {isHidden ? '₹ ••••••' : card.value}
                  </div>
                </div>

                {/* Bottom Action Buttons Row - Only for Main Balance Card */}
                {card.id === 'main' && (
                  <div className="relative z-10 flex items-center gap-2.5 mt-4">
                    <button
                      type="button"
                      onClick={() =>
                        onAction
                          ? onAction(card)
                          : onShowToast?.(`Opening ${card.primaryAction || 'Action'}...`)
                      }
                      className="flex-1 h-9.5 rounded-full bg-white hover:bg-white/95 text-xs font-semibold text-[#0F1E3D] flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer active:scale-[0.98]"
                    >
                      <Icon name="plus" size={13} strokeWidth={2.5} />
                      <span>{card.primaryAction || 'Add'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onTransfer
                          ? onTransfer(card)
                          : onShowToast?.(`Initiating transfer`)
                      }
                      className="flex-1 h-9.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.98]"
                    >
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M7 17L17 7M17 7H7M17 7V17" />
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
