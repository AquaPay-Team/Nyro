/**
 * Base Skeleton component with smooth shimmer/pulse animation
 * matches light and dark mode palette seamlessly.
 */
export function Skeleton({ className = '', rounded = 'rounded-xl', ...props }) {
  return (
    <div
      className={`animate-pulse bg-slate-200/75 dark:bg-slate-700/40 ${rounded} ${className}`}
      {...props}
    />
  )
}

/**
 * Balance Card Skeleton (matches exact 185px 3-card balance layout)
 */
export function BalanceCardsSkeleton() {
  return (
    <section aria-label="Loading account balances">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-borderDefault bg-surface p-5 flex flex-col justify-between min-h-[185px] shadow-xs relative overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-xl" />
                <Skeleton className="w-28 h-4 rounded-md" />
              </div>
              <Skeleton className="size-8 rounded-full" />
            </div>

            <div className="my-3 space-y-1.5">
              <Skeleton className="w-28 h-2.5 rounded-md" />
              <Skeleton className="w-36 h-7 rounded-lg" />
            </div>

            {i === 1 && (
              <div className="flex items-center gap-2.5">
                <Skeleton className="flex-1 h-9.5 rounded-full" />
                <Skeleton className="flex-1 h-9.5 rounded-full" />
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

/**
 * Services Grid Skeleton (matches exact 4-card service grid)
 */
export function ServicesSkeleton() {
  return (
    <section aria-label="Loading services" className="space-y-3.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-4 rounded-md" />
          <Skeleton className="w-20 h-4 rounded-md" />
          <Skeleton className="w-48 h-3 rounded-md hidden sm:block" />
        </div>
        <Skeleton className="w-20 h-7 rounded-full" />
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2 pt-0.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <div
            key={i}
            className="w-[270px] sm:w-[285px] shrink-0 rounded-2xl border border-borderDefault bg-surface p-5 flex flex-col justify-between shadow-xs"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="size-10 rounded-xl" />
              <Skeleton className="w-16 h-4 rounded-full" />
            </div>
            <div className="my-3.5 space-y-1.5">
              <Skeleton className="w-24 h-4 rounded-md" />
              <Skeleton className="w-full h-3 rounded-md" />
              <Skeleton className="w-3/4 h-3 rounded-md" />
            </div>
            <div className="pt-3 border-t border-borderDefault/60 flex items-center justify-between">
              <Skeleton className="w-20 h-3 rounded-md" />
              <Skeleton className="size-6 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/**
 * Summary Metrics Skeleton (matches exact 4 summary cards with sparkline height)
 */
export function MetricsSkeleton() {
  return (
    <section aria-label="Loading summary metrics" className="space-y-3.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-4 rounded-md" />
          <Skeleton className="w-20 h-4 rounded-md" />
          <Skeleton className="w-44 h-3 rounded-md hidden sm:block" />
        </div>
        <Skeleton className="w-28 h-7 rounded-full" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-borderDefault bg-surface p-5 min-h-[178px] flex flex-col justify-between shadow-xs"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="size-9 rounded-full" />
              <Skeleton className="w-14 h-4 rounded-md" />
            </div>
            <div className="my-2 space-y-1.5">
              <Skeleton className="w-28 h-6 rounded-lg" />
              <Skeleton className="w-24 h-3 rounded-md" />
            </div>
            <Skeleton className="w-full h-11 rounded-lg" />
            <Skeleton className="w-20 h-3 rounded-md mt-2" />
          </div>
        ))}
      </div>
    </section>
  )
}

/**
 * Revenue & Commissions Skeleton (matches container, 3 KPI cards, 2 wide slabs & 3 compact slabs)
 */
export function RevenueCommissionsSkeleton() {
  return (
    <section aria-label="Loading commissions" className="rounded-2xl border border-gray-200 dark:border-white/10 bg-surface p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex items-center justify-between pb-4 border-b border-gray-200/80 dark:border-white/10">
        <div className="space-y-1.5">
          <Skeleton className="w-48 h-5 rounded-md" />
          <Skeleton className="w-72 h-3 rounded-md" />
        </div>
        <Skeleton className="w-36 h-6 rounded-full" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl border border-borderDefault bg-surface p-5 min-h-[148px] flex flex-col justify-between shadow-xs">
            <div className="flex items-center justify-between">
              <Skeleton className="w-28 h-3 rounded-md" />
              <Skeleton className="size-9 rounded-full" />
            </div>
            <Skeleton className="w-32 h-7 rounded-lg my-2" />
            <Skeleton className="w-20 h-4 rounded-full" />
          </div>
        ))}
      </div>

      <div className="pt-2 space-y-3.5">
        <div className="flex items-center justify-between">
          <Skeleton className="w-36 h-3 rounded-md" />
          <Skeleton className="w-24 h-3 rounded-md" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="rounded-2xl border border-borderDefault bg-surface p-5 flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-full" />
                <div className="space-y-1.5">
                  <Skeleton className="w-36 h-4 rounded-md" />
                  <Skeleton className="w-24 h-3 rounded-md" />
                </div>
              </div>
              <Skeleton className="w-20 h-6 rounded-md" />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/**
 * Transactions Table Skeleton
 */
export function TransactionsTableSkeleton() {
  return (
    <section aria-label="Loading transactions table" className="bg-surface border border-gray-200 dark:border-white/10 rounded-2xl shadow-xs overflow-hidden">
      <div className="px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200/80 dark:border-white/10">
        <div className="space-y-1.5">
          <Skeleton className="w-40 h-4 rounded-md" />
          <Skeleton className="w-56 h-3 rounded-md" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="w-36 h-8 rounded-xl" />
          <Skeleton className="w-20 h-8 rounded-xl" />
        </div>
      </div>

      <div className="divide-y divide-gray-200/80 dark:divide-white/10">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-[200px]">
              <Skeleton className="size-8 rounded-full shrink-0" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="w-32 h-3.5 rounded-md" />
                <Skeleton className="w-24 h-2.5 rounded-md" />
              </div>
            </div>
            <Skeleton className="w-32 h-3.5 rounded-md hidden md:block" />
            <Skeleton className="w-28 h-3.5 rounded-md hidden sm:block" />
            <div className="text-right space-y-1">
              <Skeleton className="w-20 h-4 rounded-md ml-auto" />
              <Skeleton className="w-14 h-3 rounded-md ml-auto" />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/**
 * Full Page Dashboard Skeleton
 */
export function DashboardPageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="w-36 h-4 rounded-md" />
          <Skeleton className="w-56 h-7 rounded-lg" />
        </div>
        <Skeleton className="w-36 h-9 rounded-full" />
      </div>
      <BalanceCardsSkeleton />
      <ServicesSkeleton />
      <MetricsSkeleton />
      <RevenueCommissionsSkeleton />
      <TransactionsTableSkeleton />
    </div>
  )
}

/**
 * Profile Page Skeleton
 */
export function ProfilePageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="w-28 h-3 rounded-md" />
          <Skeleton className="w-48 h-7 rounded-lg" />
        </div>
        <Skeleton className="w-32 h-9 rounded-lg" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="rounded-2xl border border-borderDefault bg-surface p-6 space-y-5 min-h-[380px]">
          <div className="flex items-center gap-3">
            <Skeleton className="size-16 rounded-full" />
            <div className="space-y-2 flex-1">
              <Skeleton className="w-32 h-4 rounded-md" />
              <Skeleton className="w-20 h-3 rounded-md" />
            </div>
          </div>
          <div className="space-y-3 pt-3 border-t border-borderDefault">
            <Skeleton className="w-full h-4 rounded-md" />
            <Skeleton className="w-full h-4 rounded-md" />
            <Skeleton className="w-3/4 h-4 rounded-md" />
          </div>
        </div>
        <div className="rounded-2xl border border-borderDefault bg-surface p-6 min-h-[380px] space-y-4">
          <div className="flex gap-4 border-b border-borderDefault pb-3">
            <Skeleton className="w-24 h-6 rounded-md" />
            <Skeleton className="w-24 h-6 rounded-md" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="w-20 h-3 rounded-md" />
                <Skeleton className="w-full h-10 rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
