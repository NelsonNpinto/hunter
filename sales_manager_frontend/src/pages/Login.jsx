import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Gem } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/common/Toast';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  // Already logged in → redirect
  useEffect(() => {
    if (isAuthenticated) navigate('/', { replace: true });
  }, [isAuthenticated, navigate]);

  // Set page title
  useEffect(() => {
    document.title = 'Login — StackLogix Sales Manager';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setLoading(true);
    try {
      await login(username.trim(), password);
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

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{
        background: '#1C1917',
        backgroundImage: `
          radial-gradient(ellipse at 20% 50%, rgba(184,134,11,0.08) 0%, transparent 60%),
          radial-gradient(ellipse at 80% 20%, rgba(184,134,11,0.05) 0%, transparent 40%)
        `,
      }}
    >
      {/* Geometric pattern overlay */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `
            repeating-linear-gradient(45deg, #D4AF37 0px, #D4AF37 1px, transparent 1px, transparent 30px),
            repeating-linear-gradient(-45deg, #D4AF37 0px, #D4AF37 1px, transparent 1px, transparent 30px)
          `,
        }}
      />

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-[400px] mx-4"
      >
        {/* Logo area */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-lg bg-gold-gradient flex items-center justify-center mb-4 shadow-gold-glow">
            <Gem size={22} className="text-white" />
          </div>
          <h1 className="font-serif font-bold text-3xl text-gold-light tracking-wide">StackLogix</h1>
          <p className="font-sans text-xs uppercase tracking-widest text-stone-500 mt-1">
            Sales Manager Portal
          </p>
        </div>

        {/* Form card */}
        <div className="bg-white/5 backdrop-blur-sm border border-stone-700 rounded-xl p-8 shadow-elevated">
          <h2 className="font-serif font-semibold text-xl text-stone-200 mb-6">Sign in to your account</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username/Email */}
            <div>
              <label className="block text-[11px] font-sans font-medium uppercase tracking-widest text-stone-400 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="email"
                required
                placeholder="admin@example.com"
                className="w-full bg-white/5 border border-stone-700 rounded-lg px-4 py-3 text-sm font-sans text-stone-200 placeholder-stone-600
                  focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold/30 transition-all"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-[11px] font-sans font-medium uppercase tracking-widest text-stone-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  className="w-full bg-white/5 border border-stone-700 rounded-lg px-4 py-3 pr-11 text-sm font-sans text-stone-200 placeholder-stone-600
                    focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold/30 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-300 transition-colors"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              id="login-submit"
              disabled={loading || !username || !password}
              className="w-full bg-gold-gradient text-white py-3 rounded-lg font-sans font-medium text-sm
                shadow-sm hover:brightness-110 active:scale-[0.98] transition-all duration-150
                disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in...
                </span>
              ) : (
                'Sign In'
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-[11px] text-stone-600 mt-6 font-sans">
          Secure access for authorised personnel only
        </p>
      </motion.div>
    </div>
  );
}
