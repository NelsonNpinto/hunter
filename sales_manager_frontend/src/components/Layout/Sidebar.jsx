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
      style={{ 
        minWidth: collapsed ? 64 : 248,
        fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif'
      }}
      className="fixed left-0 top-0 h-screen flex flex-col overflow-hidden z-40
                 bg-white text-[#1d1d1f] border-r border-[#e0e0e0]"
    >
      {/* Brand row */}
      <div className="flex items-center justify-between gap-3 px-[18px] py-[24px] border-b border-[#e0e0e0]">
        {!collapsed ? (
          <div className="overflow-hidden">
            <h1 className="m-0 text-[#1d1d1f] text-[21px] font-semibold leading-[1.19] tracking-[0.231px] whitespace-nowrap"
                style={{ fontFamily: 'SF Pro Display, system-ui, -apple-system, sans-serif' }}>
              StackLogix
            </h1>
            <div className="mt-1.5 text-[#7a7a7a] text-[12px] font-normal uppercase tracking-[-0.12px] whitespace-nowrap"
                 style={{ fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif' }}>
              Sales Manager
            </div>
          </div>
        ) : (
          <div className="mx-auto text-[#1d1d1f] text-[21px] font-semibold leading-none"
               style={{ fontFamily: 'SF Pro Display, system-ui, -apple-system, sans-serif' }}>
            S
          </div>
        )}
        <button
          type="button"
          onClick={onToggle}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="border-none bg-transparent text-[#7a7a7a] rounded-[8px] w-8 h-8
                     flex items-center justify-center transition-all duration-150
                     hover:bg-[#f0f0f0] hover:text-[#1d1d1f]"
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-[12px] py-[24px]">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 min-h-[44px] mb-[8px] rounded-[8px] text-[12px] font-normal tracking-[-0.12px]
               no-underline transition-all duration-150
               ${collapsed ? 'justify-center px-0 py-[11px]' : 'px-[15px] py-[11px]'}
               ${isActive
                 ? 'text-[#0066cc] font-normal bg-[#fafafc]'
                 : 'text-[#1d1d1f] hover:bg-[#f0f0f0] hover:text-[#1d1d1f]'
               }`
            }
            style={{ fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif', lineHeight: 1.0 }}
          >
            <Icon size={14} className="shrink-0" />
            {!collapsed && <span className="overflow-hidden text-ellipsis whitespace-nowrap">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="mt-auto px-[18px] py-[24px] border-t border-[#e0e0e0]">
        {!collapsed ? (
          <div className="flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <p className="m-0 text-[#1d1d1f] text-[14px] font-semibold tracking-[-0.224px] overflow-hidden text-ellipsis whitespace-nowrap"
                 style={{ fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif', lineHeight: 1.29 }}>
                {user?.full_name || 'Manager'}
              </p>
              <div className="mt-1 text-[#7a7a7a] text-[10px] font-normal tracking-[-0.08px] uppercase"
                   style={{ fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif', lineHeight: 1.3 }}>
                {user?.user_role || 'manager'}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className="border-none bg-transparent text-[#7a7a7a] rounded-[8px] w-8 h-8
                         flex items-center justify-center shrink-0 transition-all duration-150
                         hover:bg-[#f0f0f0] hover:text-[#0066cc]"
            >
              <LogOut size={14} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            className="w-full border-none bg-transparent text-[#7a7a7a] rounded-[8px] h-8
                       flex items-center justify-center transition-all duration-150
                       hover:bg-[#f0f0f0] hover:text-[#0066cc]"
          >
            <LogOut size={14} />
          </button>
        )}
      </div>
    </motion.aside>
  );
}
