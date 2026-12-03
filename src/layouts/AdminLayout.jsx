import { Outlet } from 'react-router-dom'
import AppLayout from '../components/layout/AppLayout'

/**
 * Shell Layout for Admin Portal (/admin/*)
 */
export default function AdminLayout(props) {
  return (
    <AppLayout {...props} portalMode="admin">
      <Outlet />
    </AppLayout>
  )
}
