import { useCallback, useEffect, useRef, useState } from 'react'
import { apiClient, isBackendConfigured, tokenStorage } from '../core/http/apiClient'
import {
  PORTAL_SERVICES_UPDATED_EVENT,
  portalMasterService,
} from '../services/admin/portalMasterService'

const PORTAL_SYNC_THROTTLE_MS = 2000

/**
 * Reactive hook exposing Admin Service Manager toggle state to the User Panel.
 * Syncs from backend /services/portal-status when authenticated & backend is running
 * (so Normal + Incognito / multi-browser sessions stay synchronized), and seamlessly
 * falls back to frontend-only DigiPhonePay + localStorage overrides when backend is absent.
 */
export function usePortalServices() {
  const [statusMap, setStatusMap] = useState(() => portalMasterService.getStatusMap())
  const lastRemoteSyncRef = useRef(0)

  const refreshStatusMap = useCallback(() => {
    setStatusMap(portalMasterService.getStatusMap())
  }, [])

  const syncPortalStatuses = useCallback(
    async (force = false) => {
      if (import.meta.env.MODE === 'test') return
      const now = Date.now()
      if (!force && now - lastRemoteSyncRef.current < PORTAL_SYNC_THROTTLE_MS) {
        return
      }
      lastRemoteSyncRef.current = now

      const isDigiPhoneSession = tokenStorage.getUser()?.authProvider === 'digiphonepay'
      if (!isDigiPhoneSession && isBackendConfigured() && tokenStorage.getToken()) {
        try {
          const res = await apiClient.get('/services/portal-status')
          const data = res?.data || res
          const items = Array.isArray(data) ? data : data?.items || []
          if (items.length > 0) {
            portalMasterService.applyRemoteStatuses(items)
            refreshStatusMap()
            return
          }
        } catch {
          // Fall back to DigiPhonePay / localStorage when backend is unavailable
        }
      }

      const loaded = await portalMasterService.ensureServicesLoaded({ force })
      if (Array.isArray(loaded)) {
        refreshStatusMap()
      }
    },
    [refreshStatusMap],
  )

  useEffect(() => {
    let active = true

    const handleUpdate = () => {
      if (!active) return
      refreshStatusMap()
    }

    const handleStorage = (e) => {
      if (
        !e?.key ||
        e.key === 'nyro_portal_service_overrides' ||
        e.key === 'nyro_portal_services_cache'
      ) {
        handleUpdate()
      }
    }

    const handleFocusSync = () => {
      if (!active) return
      refreshStatusMap()
      syncPortalStatuses(false)
    }

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        handleFocusSync()
      }
    }

    window.addEventListener(PORTAL_SERVICES_UPDATED_EVENT, handleUpdate)
    window.addEventListener('storage', handleStorage)
    window.addEventListener('focus', handleFocusSync)
    document.addEventListener('visibilitychange', handleVisibility)

    syncPortalStatuses(true)

    return () => {
      active = false
      window.removeEventListener(PORTAL_SERVICES_UPDATED_EVENT, handleUpdate)
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('focus', handleFocusSync)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [refreshStatusMap, syncPortalStatuses])

  const isPortalServiceEnabled = useCallback(
    (codeOrCodes) => {
      if (!codeOrCodes) return true
      const codes = Array.isArray(codeOrCodes) ? codeOrCodes : [codeOrCodes]
      const known = codes.filter((c) => c && statusMap[c] !== undefined)
      if (known.length === 0) return true
      return known.some((c) => Boolean(statusMap[c].enabled))
    },
    [statusMap],
  )

  return {
    statusMap,
    isPortalServiceEnabled,
    refreshStatusMap,
  }
}
