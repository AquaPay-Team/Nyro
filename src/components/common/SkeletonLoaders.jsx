/**
 * Base Skeleton component with smooth shimmer/pulse animation
 * matches light and dark mode palette seamlessly.
 */
export function Skeleton({ className = '', rounded = 'rounded-xl', ...props }) {
  return (
    <div
      className={`animate-pulse bg-slate-200/80 dark:bg-slate-700/50 ${rounded} ${className}`}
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

            <div className="my-3 space-y-2">
              <Skeleton className="w-28 h-2.5 rounded-md" />
              <Skeleton className="w-36 h-7 rounded-lg" />
            </div>

            {i === 1 ? (
              <div className="flex items-center gap-2.5">
                <Skeleton className="w-28 h-9 rounded-lg" />
                <Skeleton className="w-24 h-9 rounded-lg" />
              </div>
            ) : (
              <div className="h-9" />
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

/**
 * Services Grid Skeleton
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
        {[1, 2, 3, 4, 5, 6].map((i) => (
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
 * Summary Metrics Skeleton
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-borderDefault bg-surface p-5 min-h-[140px] flex flex-col justify-between shadow-xs"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="size-9 rounded-full" />
              <Skeleton className="w-14 h-4 rounded-md" />
            </div>
            <div className="my-2 space-y-1.5">
              <Skeleton className="w-28 h-6 rounded-lg" />
              <Skeleton className="w-20 h-3 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/**
 * Transactions Table Skeleton
 */
export function TransactionsTableSkeleton() {
  return (
    <section aria-label="Loading transactions table" className="bg-surface border border-borderDefault rounded-2xl shadow-xs overflow-hidden">
      <div className="px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-borderSubtle">
        <div className="space-y-1.5">
          <Skeleton className="w-40 h-4 rounded-md" />
          <Skeleton className="w-56 h-3 rounded-md" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="w-36 h-8 rounded-xl" />
          <Skeleton className="w-20 h-8 rounded-xl" />
        </div>
      </div>

      <div className="divide-y divide-borderSubtle">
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
      <TransactionsTableSkeleton />
    </div>
  )
}

/**
 * Report Page Skeleton (matches TransactionReportView / TransferReturnView)
 */
export function ReportPageSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading report">
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Skeleton className="w-20 h-3 rounded-md" />
            <Skeleton className="w-3 h-3 rounded-md" />
            <Skeleton className="w-28 h-3 rounded-md" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="w-32 h-7 rounded-lg" />
            <Skeleton className="w-28 h-6 rounded-md" />
          </div>
        </div>
        <Skeleton className="w-36 h-4 rounded-md" />
      </div>

      {/* Main Card */}
      <div className="bg-surface border border-borderDefault rounded-2xl shadow-sm overflow-hidden">
        {/* Controls Row */}
        <div className="p-4 sm:p-5 border-b border-borderSubtle flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className="w-24 h-8 rounded-lg" />
            <Skeleton className="w-48 h-8 rounded-lg" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="w-24 h-8 rounded-lg" />
            <Skeleton className="w-20 h-8 rounded-lg" />
            <Skeleton className="w-16 h-8 rounded-lg" />
          </div>
        </div>

        {/* Shimmering Table */}
        <div className="divide-y divide-borderSubtle">
          <div className="p-4 bg-subtle/50 flex items-center justify-between gap-4">
            <Skeleton className="w-36 h-4 rounded-md" />
            <Skeleton className="w-32 h-4 rounded-md hidden md:block" />
            <Skeleton className="w-24 h-4 rounded-md hidden sm:block" />
            <Skeleton className="w-20 h-4 rounded-md" />
            <Skeleton className="w-16 h-4 rounded-md" />
          </div>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="p-4 flex items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-[160px]">
                <Skeleton className="w-32 h-3.5 rounded-md" />
                <Skeleton className="w-24 h-2.5 rounded-md" />
              </div>
              <Skeleton className="w-28 h-3.5 rounded-md hidden md:block" />
              <Skeleton className="w-20 h-5 rounded-md hidden sm:block" />
              <Skeleton className="w-18 h-4 rounded-md" />
              <Skeleton className="w-16 h-5 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/**
 * Form Page Skeleton (e.g. Rupay UPI Load Request)
 */
export function FormPageSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading form">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Skeleton className="w-20 h-3 rounded-md" />
            <Skeleton className="w-3 h-3 rounded-md" />
            <Skeleton className="w-28 h-3 rounded-md" />
          </div>
          <Skeleton className="w-48 h-7 rounded-lg" />
        </div>
        <Skeleton className="w-36 h-4 rounded-md" />
      </div>

      <div className="bg-surface border border-borderDefault rounded-2xl p-6 sm:p-8 max-w-2xl mx-auto space-y-5 shadow-sm">
        <div className="space-y-2">
          <Skeleton className="w-28 h-3 rounded-md" />
          <Skeleton className="w-full h-11 rounded-xl" />
        </div>
        <div className="space-y-2">
          <Skeleton className="w-24 h-3 rounded-md" />
          <Skeleton className="w-full h-11 rounded-xl" />
        </div>
        <div className="space-y-2">
          <Skeleton className="w-32 h-3 rounded-md" />
          <div className="grid grid-cols-3 gap-2">
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
          </div>
        </div>
        <Skeleton className="w-full h-11 rounded-xl mt-6" />
      </div>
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

/**
 * Login Page Skeleton
 */
export function LoginPageSkeleton() {
  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-surface border border-borderDefault rounded-2xl p-6 sm:p-8 space-y-5 shadow-sm">
        <div className="flex flex-col items-center space-y-2">
          <Skeleton className="w-36 h-10 rounded-xl" />
          <Skeleton className="w-48 h-4 rounded-md" />
        </div>
        <div className="space-y-4 pt-4">
          <div className="space-y-1.5">
            <Skeleton className="w-24 h-3 rounded-md" />
            <Skeleton className="w-full h-11 rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="w-20 h-3 rounded-md" />
            <Skeleton className="w-full h-11 rounded-xl" />
          </div>
          <Skeleton className="w-full h-11 rounded-xl mt-2" />
        </div>
      </div>
    </div>
  )
}

/**
 * Full Application Skeleton (Sidebar + Header + Dashboard)
 * Used during application startup / initial load.
 */
export function FullAppSkeleton() {
  return (
    <div className="min-h-screen flex bg-canvas text-inkPrimary font-sans antialiased">
      {/* Sidebar Skeleton */}
      <aside className="hidden lg:flex flex-col w-[240px] h-screen shrink-0 bg-surface border-r border-borderDefault p-4 space-y-6">
        <div className="flex items-center gap-3 px-2 py-1">
          <Skeleton className="size-8 rounded-lg" />
          <Skeleton className="w-28 h-6 rounded-md" />
        </div>
        <div className="space-y-2 pt-2">
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-2.5 rounded-lg">
              <Skeleton className="size-5 rounded-md" />
              <Skeleton className="w-28 h-4 rounded-md" />
            </div>
          ))}
        </div>
        <div className="mt-auto pt-4 border-t border-borderDefault">
          <div className="flex items-center gap-3 px-3 py-2">
            <Skeleton className="size-8 rounded-full" />
            <div className="space-y-1 flex-1">
              <Skeleton className="w-20 h-3 rounded-md" />
              <Skeleton className="w-14 h-2.5 rounded-md" />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header Skeleton */}
        <header className="h-16 px-4 sm:px-6 border-b border-borderDefault bg-surface flex items-center justify-between gap-4">
          <Skeleton className="w-48 sm:w-64 h-9 rounded-xl" />
          <div className="flex items-center gap-3">
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="w-28 h-8 rounded-full" />
          </div>
        </header>

        {/* Body Canvas Skeleton */}
        <main className="flex-1 px-4 sm:px-6 lg:px-7 py-6 space-y-6 max-w-[1440px] w-full mx-auto">
          <DashboardPageSkeleton />
        </main>
      </div>
    </div>
  )
}
