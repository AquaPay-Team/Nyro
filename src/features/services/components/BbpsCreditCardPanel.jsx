import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { bbpsService } from '../../../services/services/bbpsService'
import { sanitizeErrorMessage } from '../../../utils/errorHandler'
import { Skeleton } from '../../../components/common/SkeletonLoaders'
import { PATHS } from '../../../routes/paths'
import BbpsBillerDirectory from './BbpsBillerDirectory'

function BillerDirectorySkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading credit card billers" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="w-full sm:max-w-xs h-9 rounded-lg" />
        <Skeleton className="w-24 h-5 rounded-md" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="h-36 rounded-xl border border-borderDefault bg-surface p-4 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="w-7 h-5 rounded-sm" />
              <Skeleton className="w-12 h-3 rounded-sm" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="w-36 h-4 rounded-md" />
              <Skeleton className="w-24 h-3 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Production BBPS Credit Card Directory Console (/user/services/bbps).
 * Selecting a biller navigates to the dedicated routed Bill Fetch & Payment page.
 */
export default function BbpsCreditCardPanel() {
  const navigate = useNavigate()
  const [billers, setBillers] = useState([])
  const [isLoadingBillers, setIsLoadingBillers] = useState(true)
  const [billersError, setBillersError] = useState('')
  const [cardsExpanded, setCardsExpanded] = useState(true)

  const loadBillers = useCallback(async () => {
    setIsLoadingBillers(true)
    setBillersError('')
    try {
      const list = await bbpsService.getCreditCardBillers()
      setBillers(Array.isArray(list) ? list.filter((b) => b?.name || typeof b === 'string') : [])
    } catch (err) {
      setBillers([])
      setBillersError(
        sanitizeErrorMessage(err, 'Unable to load BBPS credit card billers from backend.'),
      )
    } finally {
      setIsLoadingBillers(false)
    }
  }, [])

  useEffect(() => {
    loadBillers()
  }, [loadBillers])

  const handleSelectBiller = (billerItem) => {
    const billerKey =
      typeof billerItem === 'string'
        ? billerItem
        : billerItem?.opcode || billerItem?.id || billerItem?.billerName || billerItem?.name
    if (!billerKey) return

    navigate(`${PATHS.USER_SERVICES_BBPS}/${encodeURIComponent(billerKey)}`, {
      state: { biller: billerItem },
    })
  }

  if (isLoadingBillers) {
    return <BillerDirectorySkeleton />
  }

  if (billersError) {
    return (
      <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50/70 p-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-red-900">
            BBPS Biller Directory Unavailable
          </p>
          <p className="mt-0.5 text-xs text-red-700">{billersError}</p>
        </div>
        <button
          type="button"
          onClick={loadBillers}
          className="shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 shadow-sm hover:bg-slate-50 cursor-pointer"
        >
          Retry Connection
        </button>
      </div>
    )
  }

  if (billers.length === 0) {
    return (
      <div className="rounded-xl border border-borderDefault bg-surface p-8 text-center space-y-2">
        <p className="text-sm font-semibold text-inkPrimary">No Credit Card Billers Loaded</p>
        <p className="text-xs text-inkMuted">
          BBPS credit card biller catalog will appear automatically once connected to backend.
        </p>
        <button
          type="button"
          onClick={loadBillers}
          className="mt-1 rounded-lg border border-borderDefault bg-surface px-3.5 py-1.5 text-xs font-semibold text-inkPrimary hover:bg-subtle cursor-pointer"
        >
          Refresh
        </button>
      </div>
    )
  }

  return (
    <BbpsBillerDirectory
      billers={billers}
      expanded={cardsExpanded}
      onToggleExpand={() => setCardsExpanded((v) => !v)}
      onSelectBiller={handleSelectBiller}
    />
  )
}
