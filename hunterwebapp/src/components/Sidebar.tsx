import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';
import { selectCartCount } from '../store/slices/cartSlice';
import { useAuth } from '../context/AuthContext';

const HomeIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);
const CatalogueIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
  </svg>
);
const OrdersIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" />
    <line x1="8" y1="18" x2="21" y2="18" />
    <line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" />
    <line x1="3" y1="18" x2="3.01" y2="18" />
  </svg>
);
const ProfileIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);
const CartIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
);
const DiamondIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="white" stroke="white" strokeWidth="1">
    <polygon points="12 2 22 9 12 22 2 9" />
  </svg>
);

const navItems = [
  { label: 'Home',      path: '/',          icon: <HomeIcon /> },
  { label: 'Catalogue', path: '/catalogue', icon: <CatalogueIcon /> },
  { label: 'Orders',    path: '/history',   icon: <OrdersIcon /> },
  { label: 'Profile',   path: '/profile',   icon: <ProfileIcon /> },
];

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const cartCount = useAppSelector(selectCartCount);
  const { user } = useAuth();

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const isCartActive = location.pathname.startsWith('/cart');

  const fullName = user?.full_name?.trim() ?? '';
  const initials = fullName ? fullName.slice(0, 2).toUpperCase() : 'HU';
  const displayName = fullName || 'Hunter User';

  return (
    <>
      {/* Desktop / Tablet Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-brand-logo">
            <DiamondIcon />
          </div>
          <span className="sidebar-brand-text">HUNTER</span>
        </div>

        <div className="sidebar-section-label">Menu</div>
        <nav>
          {navItems.map(item => (
            <button
              key={item.path}
              className={`nav-item${isActive(item.path) ? ' active' : ''}`}
              onClick={() => navigate(item.path)}
              title={item.label}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-divider" />
        <div className="sidebar-section-label">Orders</div>
        <button
          className={`cart-btn${isCartActive ? ' active' : ''}`}
          onClick={() => navigate('/cart')}
          title="Cart"
        >
          <CartIcon />
          <span>Cart</span>
          {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
        </button>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">{initials}</div>
            <div style={{ minWidth: 0 }}>
              <div className="sidebar-user-name">{displayName}</div>
              <div className="sidebar-user-role">Sales Agent</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Floating Pill Bottom Nav */}
      <div className="bottom-nav">
        <div className="bottom-nav-pill">
          {navItems.map(item => (
            <button
              key={item.path}
              className={`bottom-nav-item${isActive(item.path) ? ' active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
          <button
            className={`bottom-nav-item${isCartActive ? ' active' : ''}`}
            onClick={() => navigate('/cart')}
          >
            <CartIcon />
            <span>Cart</span>
            {cartCount > 0 && <span className="bottom-nav-badge">{cartCount}</span>}
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
