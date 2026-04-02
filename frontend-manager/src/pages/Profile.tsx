import { useState } from 'react';
import { useAuth } from '../AuthContext';
import { authApi } from '../api';

export default function Profile() {
  const { user, refreshUser } = useAuth();

  const [profileForm, setProfileForm] = useState({
    first_name: user?.first_name ?? '',
    last_name: user?.last_name ?? '',
    email: user?.email ?? '',
  });
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ text: '', type: '' });
  const [pwMsg, setPwMsg] = useState({ text: '', type: '' });

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg({ text: '', type: '' });
    try {
      await authApi.updateProfile(profileForm);
      await refreshUser();
      setProfileMsg({ text: 'Profile updated successfully!', type: 'success' });
    } catch (err: any) {
      setProfileMsg({ text: err.response?.data?.detail || 'Failed to update profile', type: 'error' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePwChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.confirm) {
      setPwMsg({ text: 'Passwords do not match', type: 'error' });
      return;
    }
    setSavingPw(true);
    setPwMsg({ text: '', type: '' });
    try {
      await authApi.changePassword(pwForm.current_password, pwForm.new_password);
      setPwMsg({ text: 'Password changed successfully!', type: 'success' });
      setPwForm({ current_password: '', new_password: '', confirm: '' });
    } catch (err: any) {
      setPwMsg({ text: err.response?.data?.detail || 'Failed to change password', type: 'error' });
    } finally {
      setSavingPw(false);
    }
  };

  const initials = user
    ? `${user.first_name[0]}${user.last_name[0]}`.toUpperCase()
    : 'M';

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Profile</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, maxWidth: 900 }}>
        {/* Profile info */}
        <div>
          {/* Avatar card */}
          <div className="card" style={{ marginBottom: 20, textAlign: 'center' }}>
            <div style={{
              width: 80, height: 80, borderRadius: 24, margin: '0 auto 16px',
              background: 'linear-gradient(135deg, #D4922E 0%, #C8892A 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', fontWeight: 800, fontSize: 28,
            }}>{initials}</div>
            <div style={{ fontWeight: 700, fontSize: 18 }}>{user?.first_name} {user?.last_name}</div>
            <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>{user?.email}</div>
            <div style={{ marginTop: 10 }}>
              <span className="badge badge-orange">Manager</span>
            </div>
          </div>

          {/* Edit profile form */}
          <div className="card">
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Edit Profile</h3>
            {profileMsg.text && (
              <div className={profileMsg.type === 'success' ? 'success-msg' : 'error-msg'}>
                {profileMsg.text}
              </div>
            )}
            <form onSubmit={handleProfileSave}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="field">
                  <label className="label">First Name</label>
                  <input
                    className="input"
                    value={profileForm.first_name}
                    onChange={e => setProfileForm(f => ({ ...f, first_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="field">
                  <label className="label">Last Name</label>
                  <input
                    className="input"
                    value={profileForm.last_name}
                    onChange={e => setProfileForm(f => ({ ...f, last_name: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="field">
                <label className="label">Email</label>
                <input
                  className="input"
                  type="email"
                  value={profileForm.email}
                  onChange={e => setProfileForm(f => ({ ...f, email: e.target.value }))}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={savingProfile}>
                {savingProfile ? <><span className="spinner spinner-sm" /> Saving...</> : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>

        {/* Change password */}
        <div className="card" style={{ alignSelf: 'flex-start' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Change Password</h3>
          {pwMsg.text && (
            <div className={pwMsg.type === 'success' ? 'success-msg' : 'error-msg'}>
              {pwMsg.text}
            </div>
          )}
          <form onSubmit={handlePwChange}>
            <div className="field">
              <label className="label">Current Password</label>
              <input
                className="input"
                type="password"
                placeholder="Enter current password"
                value={pwForm.current_password}
                onChange={e => setPwForm(f => ({ ...f, current_password: e.target.value }))}
                required
              />
            </div>
            <div className="field">
              <label className="label">New Password</label>
              <input
                className="input"
                type="password"
                placeholder="Minimum 8 characters"
                value={pwForm.new_password}
                onChange={e => setPwForm(f => ({ ...f, new_password: e.target.value }))}
                required minLength={8}
              />
            </div>
            <div className="field">
              <label className="label">Confirm New Password</label>
              <input
                className="input"
                type="password"
                placeholder="Repeat new password"
                value={pwForm.confirm}
                onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))}
                required minLength={8}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={savingPw}>
              {savingPw ? <><span className="spinner spinner-sm" /> Changing...</> : 'Change Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
