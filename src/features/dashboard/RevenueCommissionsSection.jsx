import { useState, useEffect } from 'react'
import Icon from '../../components/common/Icon'
import ErrorBoundary from '../../components/common/ErrorBoundary'
import { RevenueCommissionsSkeleton } from '../../components/common/SkeletonLoaders'
import { walletService } from '../../services/wallet/walletService'
import { defaultCommissionData } from '../../data/dashboardData'

export default function RevenueCommissionsSection() {
  const [data, setData] = useState(defaultCommissionData)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    let isMounted = true
    walletService
      .getCommissions()
      .then((res) => {
        if (isMounted && res) {
          setData(res)
        }
      })
      .catch(() => {})
    return () => {
      isMounted = false
    }
  }, [])

  if (isLoading) {
    return <RevenueCommissionsSkeleton />
  }

  const activeData = data || defaultCommissionData
  const metrics = activeData.metrics || []
  const slabs = activeData.slabs || []
  const featuredSlabs = slabs.filter((s) => s.featured)
  const regularSlabs = slabs.filter((s) => !s.featured)

  return (
    <section
      aria-label="Merchant Revenue and Commissions"
      className="rounded-2xl border border-gray-200 dark:border-white/10 bg-surface p-5 sm:p-6 shadow-xs space-y-5"
    >
      {/* Container Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200/80 dark:border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Icon name="award" size={16} strokeWidth={2} className="text-[#E6552B]" />
            <h2 className="text-base sm:text-[18px] font-bold tracking-tight text-inkPrimary">
              {data.title || 'Merchant Revenue & Commissions'}
            </h2>
          </div>
          <p className="text-xs sm:text-[13px] text-inkMuted mt-0.5">
            {data.subtitle || 'Operator earnings credited for each settled Bharat Connect utility payment'}
          </p>
        </div>

        {data.tier && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F5CFC3] dark:border-[#E6552B]/30 bg-[#FDF1ED] dark:bg-[#E6552B]/15 px-3 py-1 text-[11px] font-bold tracking-wide text-[#D84B22] dark:text-[#FF8A65]">
            <span className="size-1.5 rounded-full bg-current" />
            <span>{data.tier} {data.accrualNote ? `· ${data.accrualNote}` : ''}</span>
          </div>
        )}
      </div>

      {/* Row of Top KPI Cards */}
      {metrics.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {metrics.map((m, idx) => (
            <ErrorBoundary
              key={m.id || idx}
              name={`CommissionKpi-${m.id || idx}`}
              fallback={
                <div className="rounded-2xl border border-borderDefault bg-surface p-5 min-h-[148px] text-center flex flex-col justify-between">
                  <div className="text-[11px] font-bold uppercase text-inkMuted">{m.label}</div>
                  <div className="text-xs text-inkMuted">Temporarily unavailable</div>
                </div>
              }
            >
              <div
                className={`rounded-2xl p-5 flex flex-col justify-between min-h-[148px] shadow-xs relative overflow-hidden group ${
                  idx === 0
                    ? 'bg-gradient-to-br from-[#09142B] via-[#0F1E3D] to-[#172B59] border border-[#243B73] text-white'
                    : 'border border-borderDefault bg-surface hover:border-brand/40 hover:shadow-md transition-all duration-150'
                }`}
              >
                <div className="relative z-10 flex items-center justify-between">
                  <span className={`text-[11px] font-bold tracking-wider uppercase ${idx === 0 ? 'text-blue-100/80' : 'text-inkMuted'}`}>
                    {m.label}
                  </span>
                  <div className={`size-9 rounded-full flex items-center justify-center font-bold text-xs ${
                    idx === 0
                      ? 'bg-white/10 border border-white/15 text-blue-100'
                      : 'bg-subtle border border-borderDefault text-inkPrimary shrink-0'
                  }`}>
                    <Icon name={m.icon || 'trendingUp'} size={16} strokeWidth={1.9} />
                  </div>
                </div>

                <div className={`relative z-10 text-[28px] font-extrabold tracking-tight tabular-nums my-1.5 ${idx === 0 ? 'text-white' : 'text-inkPrimary'}`}>
                  {m.value}
                </div>

                <div className="relative z-10 flex items-center gap-2 text-xs">
                  {m.badge ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/12 border border-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-blue-100">
                      {m.badge}
                    </span>
                  ) : null}
                  {m.note ? (
                    <span className={idx === 0 ? 'text-blue-100/75' : 'text-inkMuted font-medium'}>
                      {m.note}
                    </span>
                  ) : null}
                </div>
              </div>
            </ErrorBoundary>
          ))}
        </div>
      )}

      {/* Utility Commission Slabs */}
      {slabs.length > 0 && (
        <div className="pt-1 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-inkMuted">
              Utility Commission Slabs
            </div>
            <div className="text-xs font-medium text-inkMuted">
              {slabs.length} Active Categories
            </div>
          </div>

          {featuredSlabs.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {featuredSlabs.map((slab) => (
                <div
                  key={slab.id}
                  className="rounded-2xl border border-[#E8ECF5] hover:border-[#CBD5E8] dark:border-white/10 dark:hover:border-white/20 bg-white dark:bg-surface p-4 sm:p-5 shadow-xs hover:shadow-md transition-all duration-150 flex items-center justify-between gap-3 relative overflow-hidden group"
                >
                  <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                    <div className="size-10 rounded-full bg-[#F8FAFF] border border-[#CBD5E8] text-[#0F1E3D] dark:bg-subtle dark:border-white/15 dark:text-inkPrimary flex items-center justify-center shrink-0">
                      <Icon name={slab.icon || 'phone'} size={17} strokeWidth={1.9} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[14px] font-bold text-[#0F1E3D] dark:text-inkPrimary truncate">
                        {slab.name}
                      </h3>
                      <span className="inline-block mt-0.5 text-[11px] font-mono font-medium text-[#2E489E] dark:text-[#8BAFF7]">
                        {slab.rate}
                      </span>
                    </div>
                  </div>

                  <div className="relative z-10 text-right shrink-0">
                    <div className="text-[16px] font-extrabold font-mono text-[#0F1E3D] dark:text-inkPrimary tabular-nums">
                      {slab.amount}
                    </div>
                    <div className="text-[11px] text-[#64748B] dark:text-inkMuted mt-0.5">
                      {slab.count}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {regularSlabs.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {regularSlabs.map((slab) => (
                <div
                  key={slab.id}
                  className="rounded-2xl border border-[#E8ECF5] hover:border-[#CBD5E8] dark:border-white/10 dark:hover:border-white/20 bg-white dark:bg-surface p-5 shadow-xs hover:shadow-md transition-all duration-150 flex flex-col justify-between gap-3 relative overflow-hidden group"
                >
                  <div className="relative z-10 flex items-center justify-between">
                    <div className="size-9 rounded-full bg-[#F8FAFF] border border-[#CBD5E8] text-[#0F1E3D] dark:bg-subtle dark:border-white/15 dark:text-inkPrimary flex items-center justify-center">
                      <Icon name={slab.icon || 'bolt'} size={16} strokeWidth={1.9} />
                    </div>
                    <span className="text-[11px] font-semibold bg-[#F4F6FB] border border-[#E2E8F4] text-[#475569] dark:bg-subtle dark:border-white/10 dark:text-inkSecondary px-2.5 py-0.5 rounded-full">
                      {slab.count}
                    </span>
                  </div>

                  <div className="relative z-10">
                    <h3 className="text-[14px] font-bold text-[#0F1E3D] dark:text-inkPrimary">
                      {slab.name}
                    </h3>
                    <div className="text-[11px] font-mono font-semibold mt-0.5 text-inkSecondary">
                      {slab.rate}
                    </div>
                  </div>

                  <div className="relative z-10 pt-2.5 border-t border-[#EEF2F9] dark:border-white/10 flex items-center justify-between">
                    <span className="text-xs text-[#64748B] dark:text-inkMuted font-medium">Commission</span>
                    <span className="text-[15px] font-extrabold font-mono text-[#0F1E3D] dark:text-inkPrimary tabular-nums">
                      {slab.amount}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
