import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Gem } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/common/Toast';

const sfProText = { fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif' }
const sfProDisplay = { fontFamily: 'SF Pro Display, system-ui, -apple-system, sans-serif' }

export default function Login() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw]     = useState(false);
  const [loading, setLoading]   = useState(false);
  const [focused, setFocused]   = useState('');
  const { login, isAuthenticated } = useAuth();
  const toast    = useToast();
  const navigate = useNavigate();

  useEffect(() => { if (isAuthenticated) navigate('/', { replace: true }) }, [isAuthenticated, navigate]);
  useEffect(() => { document.title = 'Login — StackLogix Sales Manager' }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      let msg = 'Invalid credentials';
      if (err.response?.data?.detail) {
        msg = Array.isArray(err.response.data.detail)
          ? err.response.data.detail.map(d => `${d.loc?.[d.loc.length-1]}: ${d.msg}`).join(', ')
          : err.response.data.detail;
      }
      toast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = (field, extra = '') =>
    `w-full rounded-[11px] px-4 py-3.5 text-[17px] text-[#1d1d1f] outline-none transition-all duration-150
     border placeholder-[#7a7a7a] tracking-[-0.374px] ${extra}
     ${focused === field
       ? 'border-[#0066cc] bg-white shadow-[0_0_0_3px_rgba(0,102,204,0.14)]'
       : 'border-[rgba(0,0,0,0.08)] bg-white'}`;

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden px-4 py-8"
      style={{
        background: '#1c1917',
        backgroundImage: [
          'radial-gradient(ellipse at 20% 50%, rgba(184,134,11,0.10) 0%, transparent 60%)',
          'radial-gradient(ellipse at 80% 20%, rgba(184,134,11,0.06) 0%, transparent 42%)',
          'linear-gradient(160deg, #15110f 0%, #231d19 55%, #181310 100%)',
        ].join(', '),
      }}
    >
      {/* Diamond pattern overlay */}
      <div className="absolute inset-0 opacity-[0.05] pointer-events-none" style={{
        backgroundImage: [
          'repeating-linear-gradient(45deg, #d4af37 0px, #d4af37 1px, transparent 1px, transparent 32px)',
          'repeating-linear-gradient(-45deg, #d4af37 0px, #d4af37 1px, transparent 1px, transparent 32px)',
        ].join(', '),
      }} />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[420px]"
      >
        {/* Brand */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 text-white
                          shadow-[0_10px_24px_rgba(184,134,11,0.24)]"
               style={{ background: 'linear-gradient(135deg, #d4af37, #b8860b)' }}>
            <Gem size={24} />
          </div>
          <h1 className="m-0 text-[34px] font-bold leading-none text-[#f3d98a] tracking-[0.4px]"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>StackLogix</h1>
          <div className="mt-2 text-[11px] text-[#a8a29e] tracking-[0.22em] uppercase font-semibold">
            Sales Manager Portal
          </div>
        </div>

        {/* Card */}
        <div className="rounded-3xl p-8 backdrop-blur-xl border shadow-[0_24px_60px_rgba(0,0,0,0.28)]"
             style={{ background: 'rgba(255,255,255,0.05)', borderColor: 'rgba(120,113,108,0.55)' }}>
          <h2 className="m-0 text-[26px] text-[#f5f5f4] font-semibold"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>Sign in to your account</h2>
          <p className="mt-2 mb-6 text-sm text-[#a8a29e]">
            Use your registered email and password to access the dashboard.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-[18px]">
            <div className="flex flex-col gap-2">
              <label htmlFor="email" className="text-[11px] text-[#a8a29e] tracking-[0.14em] uppercase font-bold">
                Email Address
              </label>
              <input
                id="email" type="email" value={email} required
                placeholder="manager@example.com"
                autoComplete="email"
                className={inputCls('email')}
                onChange={e => setEmail(e.target.value)}
                onFocus={() => setFocused('email')}
                onBlur={() => setFocused('')}
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="password" className="text-[11px] text-[#a8a29e] tracking-[0.14em] uppercase font-bold">
                Password
              </label>
              <div className="relative">
                <input
                  id="password" type={showPw ? 'text' : 'password'} value={password} required
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className={inputCls('password', 'pr-12')}
                  onChange={e => setPassword(e.target.value)}
                  onFocus={() => setFocused('password')}
                  onBlur={() => setFocused('')}
                />
                <button type="button"
                  onClick={() => setShowPw(v => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 border-none bg-transparent
                             text-[#a8a29e] p-1 hover:text-[#e7e5e4] transition-colors"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              id="login-submit" type="submit"
              disabled={loading || !email.trim() || !password}
              className="w-full rounded-[14px] py-3.5 mt-1.5 text-sm font-bold text-white border-none
                         transition-all duration-150 hover:enabled:brightness-105 hover:enabled:-translate-y-px
                         active:enabled:translate-y-0 disabled:opacity-55 disabled:cursor-not-allowed
                         shadow-[0_12px_28px_rgba(184,134,11,0.24)]"
              style={{ background: 'linear-gradient(135deg, #d4af37, #b8860b)' }}
            >
              {loading ? (
                <span className="inline-flex items-center justify-center gap-2.5">
                  <span className="w-4 h-4 rounded-full border-2 border-white/35 border-t-white animate-spin-slow" />
                  Signing in...
                </span>
              ) : 'Sign In'}
            </button>
          </form>
        </div>

        <div className="mt-4.5 text-center text-[#78716c] text-[11px] tracking-[0.06em] uppercase">
          Secure access for authorised personnel only
        </div>
      </motion.div>
    </div>
  );
}
