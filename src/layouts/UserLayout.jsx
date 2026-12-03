import { Outlet } from 'react-router-dom'
import AppLayout from '../components/layout/AppLayout'

/**
 * Shell Layout for User / Partner / Retailer Portal (/user/* & /kyc)
 */
export default function UserLayout(props) {
  return (
    <AppLayout {...props} portalMode="user">
      <Outlet />
    </AppLayout>
  )
}
