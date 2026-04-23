/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'serif'],
        sans: ['"DM Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        app:       { DEFAULT: '#FAF8F5' },
        sidebar:   { DEFAULT: '#1a1a2e', hover: '#252545', active: '#2a2a4a' },
        surface:   { muted: '#F5F0EB', card: '#FFFFFF', elevated: '#FEFDFB' },
        gold:      { DEFAULT: '#B8860B', light: '#D4AF37', subtle: '#F5E6C8', text: '#92710C', dark: '#8B6508' },
        diamond:   { DEFAULT: '#475569', bg: '#F1F5F9' },
        success:   { DEFAULT: '#166534', bg: '#DCFCE7' },
        warning:   { DEFAULT: '#92400E', bg: '#FEF3C7' },
        danger:    { DEFAULT: '#991B1B', bg: '#FEE2E2' },
        info:      { DEFAULT: '#1E40AF', bg: '#DBEAFE' },
        rework:    { DEFAULT: '#7C2D12', bg: '#FFEDD5' },
      },
      borderColor: {
        subtle: '#F5F0EB',
        default: '#E7E5E4',
      },
      boxShadow: {
        card:     '0 1px 3px rgba(28,25,23,0.06), 0 1px 2px rgba(28,25,23,0.04)',
        elevated: '0 4px 12px rgba(28,25,23,0.08), 0 2px 4px rgba(28,25,23,0.04)',
        'gold-glow': '0 0 0 3px rgba(184,134,11,0.15)',
      },
      borderRadius: {
        pill: '100px',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        fadeSlideUp: {
          '0%':   { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.5s ease-in-out infinite',
        'fade-in': 'fadeSlideUp 0.4s ease-out forwards',
      },
    },
  },
  plugins: [],
};
