import { NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import {
  LayoutDashboard, Users, ClipboardCheck, UserSearch, MapPin, Map,
  Building2, Gem, BarChart3, Percent, ScrollText, ChevronLeft, ChevronRight, LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { motion } from 'framer-motion';

const NAV_ITEMS = [
  { to: '/',                label: 'Dashboard',     icon: LayoutDashboard },
  { to: '/leads',           label: 'Leads',          icon: Users },
  { to: '/orders',          label: 'Orders',         icon: ClipboardCheck },
  { to: '/hunters',         label: 'Hunters',        icon: UserSearch },
  { to: '/territories',     label: 'Territories',    icon: MapPin },
  { to: '/territories/map', label: 'Territory Map',   icon: Map },
  { to: '/customers',       label: 'Customers',      icon: Building2 },
  { to: '/products',        label: 'Products',       icon: Gem },
  { to: '/analytics',       label: 'Analytics',      icon: BarChart3 },
  { to: '/discount-rules',  label: 'Discount Rules', icon: Percent },
  { to: '/activity-log',    label: 'Activity Log',   icon: ScrollText },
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
      animate={{ width: collapsed ? 56 : 240 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="fixed left-0 top-0 h-screen flex flex-col bg-[#1a1a2e] overflow-hidden z-40"
      style={{ minWidth: collapsed ? 56 : 240 }}
    >
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-6 border-b border-white/10">
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="font-serif font-bold text-xl text-gold-light tracking-wide whitespace-nowrap">
              StackLogix
            </h1>
            <p className="font-sans text-[11px] text-stone-500 uppercase tracking-[0.15em] mt-0.5 whitespace-nowrap">
              Sales Manager
            </p>
          </div>
        )}
        {collapsed && (
          <div className="font-serif font-bold text-lg text-gold-light mx-auto">S</div>
        )}
        <button
          onClick={onToggle}
          className="p-1 rounded text-stone-500 hover:text-gold-subtle hover:bg-white/5 transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 overflow-y-auto overflow-x-hidden">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'nav-item-active' : ''}`
            }
            title={collapsed ? label : undefined}
          >
            <Icon size={16} className="shrink-0" />
            {!collapsed && (
              <span className="truncate">{label}</span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User footer */}
      <div className="mt-auto border-t border-white/10 px-5 py-4">
        {!collapsed ? (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-sans text-sm text-stone-300 font-medium truncate">
                {user?.full_name || 'Manager'}
              </p>
              <p className="font-sans text-[11px] text-stone-500">
                {user?.user_role || 'MANAGER'}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded text-stone-500 hover:text-red-400 hover:bg-white/5 transition-colors shrink-0"
              title="Logout"
            >
              <LogOut size={14} />
            </button>
          </div>
        ) : (
          <button
            onClick={handleLogout}
            className="w-full flex justify-center p-1.5 rounded text-stone-500 hover:text-red-400 hover:bg-white/5 transition-colors"
            title="Logout"
          >
            <LogOut size={14} />
          </button>
        )}
      </div>
    </motion.aside>
  );
}
