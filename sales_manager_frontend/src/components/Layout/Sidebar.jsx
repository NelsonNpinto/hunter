import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, ClipboardCheck, UserSearch, MapPin,
  Building2, Gem, BarChart3, Percent, ScrollText, CalendarCheck, ChevronLeft, ChevronRight, LogOut,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  { to: '/',               label: 'Dashboard',     icon: LayoutDashboard },
  { to: '/leads',          label: 'Leads',          icon: Users },
  { to: '/orders',         label: 'Orders',         icon: ClipboardCheck },
  { to: '/hunters',        label: 'Hunters',        icon: UserSearch },
  { to: '/territories',    label: 'Territories',    icon: MapPin },
  { to: '/customers',      label: 'Customers',      icon: Building2 },
  { to: '/products',       label: 'Products',       icon: Gem },
  { to: '/analytics',      label: 'Analytics',      icon: BarChart3 },
  { to: '/discount-rules', label: 'Discount Rules', icon: Percent },
  { to: '/follow-ups',     label: 'Follow-ups',     icon: CalendarCheck },
  { to: '/activity-log',   label: 'Activity Log',   icon: ScrollText },
];

export default function Sidebar({ collapsed, onToggle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <motion.aside
      animate={{ width: collapsed ? 64 : 240 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      style={{
        minWidth: collapsed ? 64 : 240,
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
      className="fixed left-0 top-0 h-screen flex flex-col overflow-hidden z-40
                 bg-white border-r border-[#E5E7EB]"
    >
      {/* Brand row */}
      <div className="flex items-center justify-between gap-3 px-4 py-5 border-b border-[#E5E7EB]">
        {!collapsed ? (
          <div className="overflow-hidden flex items-center gap-2.5">
            {/* Amber icon mark */}
            <div style={{
              width: 30, height: 30, borderRadius: 8, flexShrink: 0,
              background: 'linear-gradient(135deg, #ef9121, #db8310)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>S</span>
            </div>
            <div>
              <div style={{ color: '#525252', fontSize: 15, fontWeight: 700, lineHeight: 1.2 }}>StackLogix</div>
              <div style={{ color: '#c8c8c8', fontSize: 11, fontWeight: 400, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Sales Manager
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto" style={{
            width: 30, height: 30, borderRadius: 8,
            background: 'linear-gradient(135deg, #ef9121, #db8310)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>S</span>
          </div>
        )}

        {!collapsed && (
          <button
            type="button"
            onClick={onToggle}
            title="Collapse sidebar"
            style={{ border: 'none', background: 'transparent', color: '#c8c8c8', borderRadius: 6, width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'background 0.15s' }}
            onMouseEnter={e => e.currentTarget.style.background = '#F3F4F6'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <ChevronLeft size={15} />
          </button>
        )}

        {collapsed && (
          <button
            type="button"
            onClick={onToggle}
            title="Expand sidebar"
            style={{ display: 'none' }}
          />
        )}
      </div>

      {/* Collapsed expand button (shown below brand when collapsed) */}
      {collapsed && (
        <button
          type="button"
          onClick={onToggle}
          title="Expand sidebar"
          style={{
            border: 'none', background: 'transparent', color: '#c8c8c8',
            width: '100%', height: 36, display: 'flex', alignItems: 'center',
            justifyContent: 'center', cursor: 'pointer', borderBottom: '1px solid #F3F4F6',
          }}
        >
          <ChevronRight size={15} />
        </button>
      )}

      {/* Nav */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: collapsed ? '12px 8px' : '12px 12px' }}>
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            title={collapsed ? label : undefined}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: collapsed ? 0 : 10,
              justifyContent: collapsed ? 'center' : 'flex-start',
              padding: collapsed ? '10px 0' : '10px 14px',
              borderRadius: 8,
              marginBottom: 2,
              textDecoration: 'none',
              fontSize: 14,
              fontWeight: isActive ? 600 : 400,
              color: isActive ? '#ef9121' : '#a3a3a3',
              background: isActive ? '#fffbf3' : 'transparent',
              transition: 'all 0.15s',
            })}
            onMouseEnter={e => {
              if (!e.currentTarget.style.background.includes('FFF8ED')) {
                e.currentTarget.style.background = '#F3F4F6';
                e.currentTarget.style.color = '#525252';
              }
            }}
            onMouseLeave={e => {
              const isActive = e.currentTarget.getAttribute('aria-current') === 'page';
              e.currentTarget.style.background = isActive ? '#fffbf3' : 'transparent';
              e.currentTarget.style.color = isActive ? '#ef9121' : '#a3a3a3';
            }}
          >
            {({ isActive }) => (
              <>
                <Icon size={16} style={{ color: isActive ? '#ef9121' : '#c8c8c8', flexShrink: 0 }} />
                {!collapsed && <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div style={{ padding: collapsed ? '16px 8px' : '16px 16px', borderTop: '1px solid #E5E7EB' }}>
        {!collapsed ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div
              onClick={() => navigate('/profile')}
              style={{ minWidth: 0, cursor: 'pointer', flex: 1, padding: '4px 0', borderRadius: 6, transition: 'background 0.15s' }}
              onMouseEnter={e => e.currentTarget.style.background = '#F3F4F6'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              <div style={{ color: '#525252', fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.full_name || 'Manager'}
              </div>
              <div style={{ color: '#c8c8c8', fontSize: 11, fontWeight: 400, textTransform: 'uppercase', marginTop: 2 }}>
                {user?.user_role || 'manager'}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              style={{ border: 'none', background: 'transparent', color: '#c8c8c8', borderRadius: 6, width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0, transition: 'all 0.15s' }}
              onMouseEnter={e => { e.currentTarget.style.background = '#FEE2E2'; e.currentTarget.style.color = '#DC2626'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#c8c8c8'; }}
            >
              <LogOut size={14} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            style={{ width: '100%', border: 'none', background: 'transparent', color: '#c8c8c8', borderRadius: 6, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.15s' }}
            onMouseEnter={e => { e.currentTarget.style.background = '#FEE2E2'; e.currentTarget.style.color = '#DC2626'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#c8c8c8'; }}
          >
            <LogOut size={14} />
          </button>
        )}
      </div>
    </motion.aside>
  );
}
