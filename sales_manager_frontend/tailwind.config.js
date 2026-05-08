/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // ── Brand (amber/gold) ──────────────────────────────────
        primary: {
          DEFAULT: '#ef9121',
          light:   '#fffbf3',
          dark:    '#db8310',
          hover:   '#db8310',
          shadow:  'rgba(239,145,33,0.30)',
        },
        // ── Page surfaces ───────────────────────────────────────
        app: '#f2f2f2',
        surface: {
          DEFAULT: '#FFFFFF',
          alt:     '#FAFAFA',
        },
        border: {
          DEFAULT: '#E5E7EB',
          light:   '#F3F4F6',
        },
        // ── Text ────────────────────────────────────────────────
        txt: {
          DEFAULT: '#525252',
          secondary: '#a3a3a3',
          muted:   '#c8c8c8',
          faint:   '#c8c8c8',
          table:   '#374151',
        },
        // ── Legacy alias (keeps existing pages working) ─────────
        gold: {
          DEFAULT: '#ef9121',
          dim:     '#db8310',
          glow:    'rgba(239,145,33,0.15)',
          subtle:  'rgba(239,145,33,0.08)',
        },
        // ── Status ──────────────────────────────────────────────
        success: {
          DEFAULT: '#16A34A',
          bg:      '#DCFCE7',
        },
        warning: {
          DEFAULT: '#D97706',
          bg:      '#FEF3C7',
        },
        danger: {
          DEFAULT: '#DC2626',
          bg:      '#FEE2E2',
        },
        info: {
          DEFAULT: '#2563EB',
          bg:      'rgba(37,99,235,0.10)',
        },
        rework: {
          DEFAULT: '#D97706',
          bg:      '#FEF3C7',
        },
        purple: {
          badge:   'rgba(139,92,246,0.12)',
          text:    '#7C3AED',
        },
        // ── Sidebar (now light) ──────────────────────────────────
        sidebar: {
          DEFAULT: '#FFFFFF',
          text:    '#a3a3a3',
          hover:   '#F3F4F6',
          active:  '#fffbf3',
          gold:    '#ef9121',
          sub:     '#c8c8c8',
          border:  '#E5E7EB',
        },
      },
      borderRadius: {
        sm:   '6px',
        md:   '8px',
        lg:   '12px',
        xl:   '16px',
        pill: '24px',
        full: '9999px',
      },
      boxShadow: {
        card:    '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)',
        modal:   '0 4px 16px rgba(0,0,0,0.12)',
        primary: '0 2px 8px rgba(239,145,33,0.35)',
        topbar:  '0 1px 0 #E5E7EB',
        sidebar: '1px 0 0 #E5E7EB',
        tooltip: '0 2px 8px rgba(0,0,0,0.12)',
      },
      keyframes: {
        fadeIn:     { from: { opacity: '0' },                                to: { opacity: '1' } },
        slideUp:    { from: { opacity: '0', transform: 'translateY(16px)' }, to: { opacity: '1', transform: 'none' } },
        slideLeft:  { from: { opacity: '0', transform: 'translateX(20px)' }, to: { opacity: '1', transform: 'none' } },
        slideDown:  { from: { opacity: '0', transform: 'translateY(-8px)' }, to: { opacity: '1', transform: 'none' } },
        pageFadeIn: { from: { opacity: '0', transform: 'translateY(8px)' },  to: { opacity: '1', transform: 'none' } },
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
        content: '1440px',
      },
    },
  },
  plugins: [],
};
