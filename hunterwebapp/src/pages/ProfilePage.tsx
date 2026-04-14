import React, { useState } from 'react';
import Layout from '../components/Layout';
import TopBar from '../components/TopBar';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';

const inputStyle = (focused: boolean): React.CSSProperties => ({
  border: `1px solid ${focused ? '#ef9121' : '#e9e9e9'}`,
  borderRadius: 12,
  padding: '12px 16px',
  fontSize: 15,
  outline: 'none',
  width: '100%',
  background: 'white',
  color: '#525252',
  transition: 'border-color 0.15s',
  boxSizing: 'border-box',
});

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#525252', marginBottom: 6 }}>
    {children}
  </label>
);

const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => (
  <div style={{
    position: 'fixed', inset: 0,
    background: 'rgba(0,0,0,0.4)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    zIndex: 100,
  }}>
    <div style={{
      background: 'white', borderRadius: 24, padding: 32,
      width: '100%', maxWidth: 440, margin: 24,
      boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h3 style={{ fontSize: 20, fontWeight: 700, color: '#525252' }}>{title}</h3>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#a3a3a3', fontSize: 20 }}>✕</button>
      </div>
      {children}
    </div>
  </div>
);

const ProfileItem: React.FC<{
  icon: React.ReactNode;
  label: string;
  subtitle?: string;
  onClick?: () => void;
  danger?: boolean;
}> = ({ icon, label, subtitle, onClick, danger }) => (
  <button
    onClick={onClick}
    style={{
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      padding: '16px 0',
      borderBottom: '1px solid #f3f4f6',
      background: 'none',
      border: 'none',
      cursor: onClick ? 'pointer' : 'default',
      textAlign: 'left',
      borderRadius: 0,
    }}
  >
    <div style={{
      width: 40, height: 40, borderRadius: 12,
      background: danger ? '#fef2f2' : '#f9fafb',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: danger ? '#ef4444' : '#525252',
      flexShrink: 0,
    }}>
      {icon}
    </div>
    <div style={{ flex: 1 }}>
      <p style={{ fontSize: 15, fontWeight: 600, color: danger ? '#ef4444' : '#525252' }}>{label}</p>
      {subtitle && <p style={{ fontSize: 13, color: '#a3a3a3', marginTop: 2 }}>{subtitle}</p>}
    </div>
    {onClick && !danger && (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a3a3a3" strokeWidth="2">
        <polyline points="9 18 15 12 9 6" />
      </svg>
    )}
  </button>
);

const ProfilePage: React.FC = () => {
  const { user, logout, refreshUser } = useAuth();

  // Modal states
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  // Edit Profile form
  const [editForm, setEditForm] = useState({ full_name: '', email: '' });
  const [editFocused, setEditFocused] = useState<string | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState('');

  // Change Password form
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [pwFocused, setPwFocused] = useState<string | null>(null);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  const fullName = user?.full_name?.trim() ?? '';
  const initials = fullName
    ? fullName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : (user?.email?.[0] || 'U').toUpperCase();

  const openEditModal = () => {
    setEditForm({
      full_name: user?.full_name || '',
      email: user?.email || '',
    });
    setEditError('');
    setEditSuccess('');
    setShowEditModal(true);
  };

  const handleEditSave = async () => {
    setEditLoading(true);
    setEditError('');
    setEditSuccess('');
    try {
      await authApi.updateProfile({
        full_name: editForm.full_name || undefined,
        email: editForm.email || undefined,
      });
      await refreshUser();
      setEditSuccess('Profile updated successfully!');
      setTimeout(() => setShowEditModal(false), 1200);
    } catch (err: any) {
      setEditError(err?.response?.data?.detail || 'Failed to update profile. Please try again.');
    } finally {
      setEditLoading(false);
    }
  };

  const openPasswordModal = () => {
    setPwForm({ current_password: '', new_password: '', confirm_password: '' });
    setPwError('');
    setPwSuccess('');
    setShowPasswordModal(true);
  };

  const handlePasswordSave = async () => {
    if (pwForm.new_password !== pwForm.confirm_password) {
      setPwError('New passwords do not match.');
      return;
    }
    if (pwForm.new_password.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    setPwLoading(true);
    setPwError('');
    setPwSuccess('');
    try {
      await authApi.changePassword({
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
      });
      setPwSuccess('Password changed successfully!');
      setTimeout(() => setShowPasswordModal(false), 1200);
    } catch (err: any) {
      setPwError(err?.response?.data?.detail || 'Failed to change password. Check your current password.');
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <Layout>
      <TopBar title="Profile" />
      <div style={{ padding: '24px 28px', maxWidth: 640, margin: '0 auto' }}>

        {/* Profile Card */}
        <div style={{ background: 'white', borderRadius: 24, padding: 32, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', textAlign: 'center', marginBottom: 16 }}>
          <div style={{
            width: 100, height: 100, borderRadius: '50%',
            background: '#f0f0f0',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
            fontSize: 36, fontWeight: 800, color: '#525252',
          }}>
            {initials}
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: '#525252', marginBottom: 4 }}>
            {fullName || 'User'}
          </h2>
          <p style={{ fontSize: 14, color: '#a3a3a3', textTransform: 'capitalize', marginBottom: 2 }}>
            {user?.user_role || 'Sales Representative'}
          </p>
          <p style={{ fontSize: 14, color: '#a3a3a3' }}>{user?.email}</p>
        </div>

        {/* Account Details */}
        <div style={{ background: 'white', borderRadius: 24, padding: '8px 24px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', marginBottom: 16 }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: '#a3a3a3', letterSpacing: '-0.64px', padding: '16px 0 8px' }}>
            ACCOUNT DETAILS
          </p>
          <ProfileItem
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>}
            label="Edit Profile"
            subtitle={fullName || 'Update your name & email'}
            onClick={openEditModal}
          />
          <ProfileItem
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>}
            label="Performance Dashboard"
            subtitle="View your sales metrics"
            onClick={() => {}}
          />
        </div>

        {/* Settings */}
        <div style={{ background: 'white', borderRadius: 24, padding: '8px 24px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', marginBottom: 16 }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: '#a3a3a3', letterSpacing: '-0.64px', padding: '16px 0 8px' }}>
            SETTINGS
          </p>
          <ProfileItem
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /><path d="M19.07 4.93l-1.41 1.41M4.93 4.93l1.41 1.41M12 2v2M12 20v2M20 12h2M2 12h2M17.66 17.66l1.41 1.41M4.93 19.07l1.41-1.41" /></svg>}
            label="Change Password"
            subtitle="Update your account password"
            onClick={openPasswordModal}
          />
          <ProfileItem
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>}
            label="Notifications"
            onClick={() => {}}
          />
          <ProfileItem
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>}
            label="Privacy Centre"
            onClick={() => {}}
          />
          <ProfileItem
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>}
            label="Log Out"
            onClick={() => setShowLogoutModal(true)}
            danger
          />
        </div>
      </div>

      {/* ── Edit Profile Modal ── */}
      {showEditModal && (
        <Modal title="Edit Profile" onClose={() => setShowEditModal(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <Label>Full Name</Label>
              <input
                value={editForm.full_name}
                onChange={e => setEditForm(p => ({ ...p, full_name: e.target.value }))}
                onFocus={() => setEditFocused('full_name')}
                onBlur={() => setEditFocused(null)}
                style={inputStyle(editFocused === 'full_name')}
                placeholder="Full name"
              />
            </div>
            <div>
              <Label>Email</Label>
              <input
                type="email"
                value={editForm.email}
                onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))}
                onFocus={() => setEditFocused('email')}
                onBlur={() => setEditFocused(null)}
                style={inputStyle(editFocused === 'email')}
                placeholder="you@example.com"
              />
            </div>

            {editError && (
              <div style={{ padding: '10px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, color: '#ef4444', fontSize: 13 }}>
                {editError}
              </div>
            )}
            {editSuccess && (
              <div style={{ padding: '10px 14px', background: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: 10, color: '#16a34a', fontSize: 13 }}>
                {editSuccess}
              </div>
            )}

            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
              <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn-primary" style={{ flex: 2 }} onClick={handleEditSave} disabled={editLoading}>
                {editLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Change Password Modal ── */}
      {showPasswordModal && (
        <Modal title="Change Password" onClose={() => setShowPasswordModal(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <Label>Current Password</Label>
              <input
                type="password"
                value={pwForm.current_password}
                onChange={e => setPwForm(p => ({ ...p, current_password: e.target.value }))}
                onFocus={() => setPwFocused('current')}
                onBlur={() => setPwFocused(null)}
                style={inputStyle(pwFocused === 'current')}
                placeholder="Enter current password"
              />
            </div>
            <div>
              <Label>New Password</Label>
              <input
                type="password"
                value={pwForm.new_password}
                onChange={e => setPwForm(p => ({ ...p, new_password: e.target.value }))}
                onFocus={() => setPwFocused('new')}
                onBlur={() => setPwFocused(null)}
                style={inputStyle(pwFocused === 'new')}
                placeholder="At least 6 characters"
              />
            </div>
            <div>
              <Label>Confirm New Password</Label>
              <input
                type="password"
                value={pwForm.confirm_password}
                onChange={e => setPwForm(p => ({ ...p, confirm_password: e.target.value }))}
                onFocus={() => setPwFocused('confirm')}
                onBlur={() => setPwFocused(null)}
                style={inputStyle(pwFocused === 'confirm')}
                placeholder="Repeat new password"
              />
            </div>

            {pwError && (
              <div style={{ padding: '10px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, color: '#ef4444', fontSize: 13 }}>
                {pwError}
              </div>
            )}
            {pwSuccess && (
              <div style={{ padding: '10px 14px', background: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: 10, color: '#16a34a', fontSize: 13 }}>
                {pwSuccess}
              </div>
            )}

            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
              <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setShowPasswordModal(false)}>Cancel</button>
              <button className="btn-primary" style={{ flex: 2 }} onClick={handlePasswordSave} disabled={pwLoading}>
                {pwLoading ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Logout Confirm Modal ── */}
      {showLogoutModal && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 100,
        }}>
          <div style={{
            background: 'white', borderRadius: 24, padding: 32,
            width: '100%', maxWidth: 360, margin: 24,
            boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
          }}>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <div style={{
                width: 64, height: 64, borderRadius: '50%',
                background: '#fef2f2',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 16px',
              }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </div>
              <h3 style={{ fontSize: 20, fontWeight: 700, color: '#525252', marginBottom: 8 }}>Log Out?</h3>
              <p style={{ fontSize: 15, color: '#a3a3a3' }}>You will be signed out of your account.</p>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setShowLogoutModal(false)}>Cancel</button>
              <button onClick={logout} style={{ flex: 1, padding: '14px', borderRadius: 100, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 15, color: 'white', background: '#ef4444', fontFamily: 'var(--font)' }}>Log Out</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default ProfilePage;
