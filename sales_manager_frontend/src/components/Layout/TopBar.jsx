import { Link } from 'react-router-dom';
import { Bell, AlertTriangle } from 'lucide-react';
import Breadcrumb from '../common/Breadcrumb';
import { useNotifications } from '../../context/NotificationContext';

export default function TopBar({ pendingCount, staleCount, breadcrumbItems }) {
  const { unreadCount } = useNotifications();
  return (
    <header
      style={{
        height: 56,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        padding: '0 24px',
        background: '#FFFFFF',
        borderBottom: '1px solid #E5E7EB',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      <Breadcrumb items={breadcrumbItems} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        <Link
          to="/notifications"
          style={{
            position: 'relative',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 36,
            height: 36,
            borderRadius: '50%',
            background: unreadCount > 0 ? '#FEF3C7' : '#F3F4F6',
            color: unreadCount > 0 ? '#D97706' : '#6B7280',
            textDecoration: 'none',
            transition: 'all 0.15s',
          }}
        >
          <Bell size={16} />
          {unreadCount > 0 && (
            <span style={{
              position: 'absolute',
              top: -2,
              right: -2,
              minWidth: 18,
              height: 18,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 5px',
              borderRadius: 9,
              fontSize: 10,
              fontWeight: 700,
              background: '#EF4444',
              color: '#fff',
              border: '2px solid #fff',
            }}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Link>
        {pendingCount > 0 && (
          <Link
            to="/orders?status=PENDING_APPROVAL"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 16px',
              borderRadius: 24,
              fontSize: 13,
              fontWeight: 600,
              background: '#ef9121',
              color: '#fff',
              textDecoration: 'none',
              boxShadow: '0 2px 8px rgba(239,145,33,0.30)',
              transition: 'background 0.15s',
            }}
          >
            <Bell size={13} />
            {pendingCount} Pending
          </Link>
        )}
        {staleCount > 0 && (
          <Link
            to="/leads?stale=true"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 16px',
              borderRadius: 24,
              fontSize: 13,
              fontWeight: 600,
              background: '#FEF3C7',
              color: '#D97706',
              textDecoration: 'none',
              border: '1px solid #FDE68A',
              transition: 'background 0.15s',
            }}
          >
            <AlertTriangle size={13} />
            {staleCount} Stale
          </Link>
        )}
      </div>
    </header>
  );
}
