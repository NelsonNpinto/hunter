/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        app: '#f4f5f8',
        surface: {
          DEFAULT: '#ffffff',
          alt:     '#f9fafb',
        },
        border: {
          DEFAULT: '#e5e7eb',
          light:   '#f3f4f6',
        },
        gold: {
          DEFAULT: '#D4AF37',
          dim:     '#B8860B',
          glow:    'rgba(212,175,55,0.15)',
          subtle:  'rgba(212,175,55,0.08)',
        },
        success: {
          DEFAULT: '#10b981',
          bg:      'rgba(16,185,129,0.12)',
        },
        warning: {
          DEFAULT: '#f59e0b',
          bg:      'rgba(245,158,11,0.12)',
        },
        danger: {
          DEFAULT: '#ef4444',
          bg:      'rgba(239,68,68,0.12)',
        },
        info: {
          DEFAULT: '#3b82f6',
          bg:      'rgba(59,130,246,0.12)',
        },
        rework: {
          DEFAULT: '#fb923c',
          bg:      'rgba(251,146,60,0.12)',
        },
        purple: {
          badge:   'rgba(167,139,250,0.12)',
          text:    '#8b5cf6',
        },
        txt: {
          DEFAULT: '#1f2937',
          muted:   '#6b7280',
          faint:   '#9ca3af',
        },
        sidebar: {
          DEFAULT: '#1a1a2e',
          text:    '#e2e8f0',
          hover:   '#2a2a4a',
          active:  '#333355',
          gold:    '#f3d98a',
          sub:     '#8f8a83',
        },
      },
      borderRadius: {
        sm:   '6px',
        md:   '10px',
        lg:   '14px',
        xl:   '18px',
        pill: '9999px',
      },
      boxShadow: {
        card:    '0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.08)',
        modal:   '0 8px 40px rgba(0,0,0,0.18)',
        topbar:  '0 1px 0 #e5e7eb, 0 2px 8px rgba(0,0,0,0.04)',
        sidebar: '8px 0 24px rgba(15,23,42,0.18)',
      },
      keyframes: {
        fadeIn:     { from: { opacity: '0' },                                   to: { opacity: '1' } },
        slideUp:    { from: { opacity: '0', transform: 'translateY(16px)' },    to: { opacity: '1', transform: 'none' } },
        slideLeft:  { from: { opacity: '0', transform: 'translateX(20px)' },    to: { opacity: '1', transform: 'none' } },
        slideDown:  { from: { opacity: '0', transform: 'translateY(-8px)' },    to: { opacity: '1', transform: 'none' } },
        pageFadeIn: { from: { opacity: '0', transform: 'translateY(8px)' },     to: { opacity: '1', transform: 'none' } },
        shimmer:    { '0%': { backgroundPosition: '200% 0' }, '100%': { backgroundPosition: '-200% 0' } },
        spin:       { to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        'fade-in':    'fadeIn 0.15s ease',
        'slide-up':   'slideUp 0.2s ease',
        'slide-left': 'slideLeft 0.25s ease',
        'slide-down': 'slideDown 0.2s ease',
        'page-enter': 'pageFadeIn 0.2s ease',
        'shimmer':    'shimmer 1.4s infinite',
        'spin-slow':  'spin 0.7s linear infinite',
      },
      maxWidth: {
        content: '1400px',
      },
    },
  },
  plugins: [],
};
