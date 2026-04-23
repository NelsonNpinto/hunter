import { Routes, Route, NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Users, ShoppingCart, Package,
  UserCheck, Building2, Map, BarChart2, Clock, Bell
} from 'lucide-react'
import { useToast, ToastContainer } from './components/Toast'
import Dashboard from './pages/Dashboard'
import Leads from './pages/Leads'
import LeadDetail from './pages/LeadDetail'
import Orders from './pages/Orders'
import OrderDetail from './pages/OrderDetail'
import Hunters from './pages/Hunters'
import HunterDetail from './pages/HunterDetail'
import Products from './pages/Products'
import ProductDetail from './pages/ProductDetail'
import Customers from './pages/Customers'
import CustomerDetail from './pages/CustomerDetail'
import Territories from './pages/Territories'
import Analytics from './pages/Analytics'
import ActivityLog from './pages/ActivityLog'
import Notifications from './pages/Notifications'
import NotificationBell from './components/NotificationBell'

const NAV_SECTIONS = [
  {
    label: 'Core',
    items: [
      { to: '/',          label: 'Dashboard',   icon: LayoutDashboard },
      { to: '/leads',     label: 'Leads',       icon: Users },
      { to: '/orders',    label: 'Orders',      icon: ShoppingCart },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/hunters',     label: 'Hunters',     icon: UserCheck },
      { to: '/territories', label: 'Territories', icon: Map },
      { to: '/customers',   label: 'Customers',   icon: Building2 },
      { to: '/products',    label: 'Products',    icon: Package },
    ],
  },
  {
    label: 'Insights',
    items: [
      { to: '/analytics',    label: 'Analytics',    icon: BarChart2 },
      { to: '/activity-log', label: 'Activity Log', icon: Clock },
    ],
  },
]

export default function App() {
  const { toasts, addToast } = useToast()

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">S</div>
          <div>
            <div className="sidebar-logo-text">StackLogix</div>
            <div className="sidebar-logo-sub">Sales Manager</div>
          </div>
        </div>
        <nav className="sidebar-nav">
          {NAV_SECTIONS.map(section => (
            <div key={section.label}>
              <div className="sidebar-section-label">{section.label}</div>
              {section.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                >
                  <Icon size={16} />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <span className="topbar-title">
            StackLogix — <span>Sales Manager</span>
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <NotificationBell />
            <div className="topbar-user">
              <div className="topbar-avatar">RS</div>
              Rahul Singh
            </div>
          </div>
        </header>
        <main className="page-content">
          <Routes>
            <Route path="/"              element={<Dashboard    toast={addToast} />} />
            <Route path="/leads"         element={<Leads        toast={addToast} />} />
            <Route path="/leads/:leadId" element={<LeadDetail   toast={addToast} />} />
            <Route path="/orders"        element={<Orders       toast={addToast} />} />
            <Route path="/orders/:soId"  element={<OrderDetail  toast={addToast} />} />
            <Route path="/hunters"       element={<Hunters      toast={addToast} />} />
            <Route path="/hunters/:hunterId" element={<HunterDetail toast={addToast} />} />
            <Route path="/products"      element={<Products     toast={addToast} />} />
            <Route path="/products/:productId" element={<ProductDetail toast={addToast} />} />
            <Route path="/customers"          element={<Customers      toast={addToast} />} />
            <Route path="/customers/:partyId"  element={<CustomerDetail toast={addToast} />} />
            <Route path="/territories"   element={<Territories  toast={addToast} />} />
            <Route path="/analytics"     element={<Analytics    toast={addToast} />} />
            <Route path="/activity-log"  element={<ActivityLog  toast={addToast} />} />
            <Route path="/notifications" element={<Notifications toast={addToast} />} />
          </Routes>
        </main>
      </div>

      <ToastContainer toasts={toasts} />
    </div>
  )
}
