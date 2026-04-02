import { useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../AuthContext';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(145deg, #DB8310 0%, #E89A3C 50%, #F8D57C 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '20px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Decorative orb */}
      <div style={{
        position: 'absolute', top: '-160px', right: '-100px',
        width: '480px', height: '480px', borderRadius: '50%',
        background: 'radial-gradient(ellipse, rgba(255,255,255,0.18) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', bottom: '-100px', left: '-80px',
        width: '360px', height: '360px', borderRadius: '50%',
        background: 'radial-gradient(ellipse, rgba(255,255,255,0.1) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <div style={{ width: '100%', maxWidth: 420, position: 'relative', zIndex: 1 }}>
        {/* Logo area */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{
            width: 68, height: 68, borderRadius: 20,
            background: 'linear-gradient(135deg, #D4922E 0%, #C8892A 100%)',
            margin: '0 auto 18px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 32px rgba(200,137,42,0.4)',
          }}>
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
            </svg>
          </div>
          <h1 style={{ color: 'white', fontSize: 30, fontWeight: 800, marginBottom: 6, letterSpacing: '-0.03em' }}>Hunter</h1>
          <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: 14, fontWeight: 500 }}>Manager Portal</p>
        </div>

        {/* Card */}
        <div style={{
          background: '#FFFFFF', borderRadius: 24, padding: '32px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.14), 0 4px 20px rgba(0,0,0,0.08)',
        }}>
          <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4, color: 'var(--text)', letterSpacing: '-0.03em' }}>Welcome back</h2>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 28, fontWeight: 500 }}>Sign in to your manager account</p>

          {error && <div className="error-msg">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label className="label">Email</label>
              <input
                className="input"
                type="email"
                placeholder="manager@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div className="field" style={{ marginBottom: 28 }}>
              <label className="label">Password</label>
              <input
                className="input"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '14px 24px', fontSize: 15 }}
              disabled={loading}
            >
              {loading ? <span className="spinner spinner-sm" /> : 'Sign In'}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.65)', fontSize: 12, marginTop: 24, fontWeight: 500 }}>
          Manager access only · Hunter Sales Management
        </p>
      </div>
    </div>
  );
}
