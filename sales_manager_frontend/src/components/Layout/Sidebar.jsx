import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, ClipboardCheck, UserSearch, MapPin, Map,
  Building2, Gem, BarChart3, Percent, ScrollText, ChevronLeft, ChevronRight, LogOut,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  { to: '/',               label: 'Dashboard',     icon: LayoutDashboard },
  { to: '/leads',          label: 'Leads',          icon: Users },
  { to: '/orders',         label: 'Orders',         icon: ClipboardCheck },
  { to: '/hunters',        label: 'Hunters',        icon: UserSearch },
  { to: '/territories',    label: 'Territories',    icon: MapPin },
  // { to: '/territories/map',label: 'Territory Map',  icon: Map },
  { to: '/customers',      label: 'Customers',      icon: Building2 },
  { to: '/products',       label: 'Products',       icon: Gem },
  { to: '/analytics',      label: 'Analytics',      icon: BarChart3 },
  { to: '/discount-rules', label: 'Discount Rules', icon: Percent },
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
      animate={{ width: collapsed ? 64 : 248 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      style={{ minWidth: collapsed ? 64 : 248 }}
      className="fixed left-0 top-0 h-screen flex flex-col overflow-hidden z-40
                 bg-sidebar text-sidebar-text border-r border-white/[0.06] shadow-sidebar"
    >
      {/* Brand row */}
      <div className="flex items-center justify-between gap-3 px-[18px] py-[22px] border-b border-white/[0.08]">
        {!collapsed ? (
          <div className="overflow-hidden">
            <h1 className="m-0 text-sidebar-gold text-[23px] font-bold leading-none tracking-[0.4px] whitespace-nowrap"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>
              StackLogix
            </h1>
            <div className="mt-1.5 text-sidebar-sub text-[10px] font-bold uppercase tracking-[0.18em] whitespace-nowrap">
              Sales Manager
            </div>
          </div>
        ) : (
          <div className="mx-auto text-sidebar-gold text-[24px] font-bold leading-none"
               style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>
            S
          </div>
        )}
        <button
          type="button"
          onClick={onToggle}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="border-none bg-transparent text-sidebar-sub rounded-lg w-7 h-7
                     flex items-center justify-center transition-all duration-150
                     hover:bg-white/[0.08] hover:text-sidebar-gold"
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-[10px] py-[14px]">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 min-h-[40px] mb-1 rounded-xl text-[14px] font-medium
               no-underline transition-all duration-150
               ${collapsed ? 'justify-center px-0 py-[10px]' : 'px-3 py-[10px]'}
               ${isActive
                 ? 'text-sidebar-gold font-semibold'
                 : 'text-slate-300 hover:bg-white/[0.06] hover:text-white hover:translate-x-0.5'
               }`
            }
            style={({ isActive }) => isActive ? {
              background: 'linear-gradient(90deg, rgba(212,175,55,0.18) 0%, rgba(212,175,55,0.06) 100%)',
              boxShadow: 'inset 3px 0 0 #d4af37',
            } : {}}
          >
            <Icon size={17} className="shrink-0" />
            {!collapsed && <span className="overflow-hidden text-ellipsis whitespace-nowrap">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="mt-auto px-[18px] py-4 border-t border-white/[0.08]">
        {!collapsed ? (
          <div className="flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <p className="m-0 text-[#e7e5e4] text-sm font-semibold overflow-hidden text-ellipsis whitespace-nowrap">
                {user?.full_name || 'Manager'}
              </p>
              <div className="mt-1 text-sidebar-sub text-[10px] font-bold tracking-[0.12em] uppercase">
                {user?.user_role || 'manager'}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className="border-none bg-transparent text-sidebar-sub rounded-[10px] w-8 h-8
                         flex items-center justify-center shrink-0 transition-all duration-150
                         hover:bg-white/[0.08] hover:text-red-400"
            >
              <LogOut size={15} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            className="w-full border-none bg-transparent text-sidebar-sub rounded-[10px] h-8
                       flex items-center justify-center transition-all duration-150
                       hover:bg-white/[0.08] hover:text-red-400"
          >
            <LogOut size={15} />
          </button>
        )}
      </div>
    </motion.aside>
  );
}
