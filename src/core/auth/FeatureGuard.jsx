import { useTenant } from '../../tenants/TenantProvider'

/**
 * FeatureGuard: Conditional rendering based on tenant feature flags
 * e.g. <FeatureGuard featureKey="enableRupayUpi">...</FeatureGuard>
 */
export default function FeatureGuard({ featureKey, fallback = null, children }) {
  const { features } = useTenant()

  if (featureKey && !features[featureKey]) {
    return fallback
  }

  return children
}
