import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

/**
 * Reusable stat card with icon, label, value.
 * Used on dashboard KPI rows and other summary sections.
 */
export default function Card({
  icon: Icon,
  label,
  value,
  tintClass = 'bg-gold-subtle',
  iconClass = 'text-gold',
  href,
  delay = 0,
  className = '',
  showPulse = false,
}) {
  const navigate = useNavigate();

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      onClick={() => href && navigate(href)}
      className={`bg-white rounded-xl shadow-card border border-stone-100 p-5
        hover:shadow-elevated hover:border-gold/20 transition-all duration-200 group
        ${href ? 'cursor-pointer' : ''} ${className}`}
    >
      {Icon && (
        <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-3
          group-hover:bg-gold-light/20 transition-colors ${tintClass}`}>
          <Icon size={20} className={iconClass} />
        </div>
      )}
      <div>
        <p className="font-sans text-xs text-stone-400 uppercase tracking-wider font-medium flex items-center gap-1.5">
          {label}
          {showPulse && (
            <span className="inline-block w-2 h-2 rounded-full bg-danger animate-pulse" />
          )}
        </p>
        <p className="font-sans text-2xl font-bold text-stone-900 mt-1">
          {value ?? '—'}
        </p>
      </div>
    </motion.div>
  );
}
