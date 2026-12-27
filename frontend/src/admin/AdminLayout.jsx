import AdminSidebar from './AdminSidebar'
import DashboardShell from '../shared/DashboardShell'

export default function AdminLayout() {
  return (
      <DashboardShell brandTo="/admin/dashboard" sidebarId="admin-sidebar" menuLabel="Admin sections"
        sidebar={(onNavigate, brand, mobileLinks, toggle) => <AdminSidebar onNavigate={onNavigate} brand={brand} mobileLinks={mobileLinks} toggle={toggle} />} />
  )
}
