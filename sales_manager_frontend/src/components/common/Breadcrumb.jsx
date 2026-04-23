import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

/**
 * Breadcrumb — accepts an array of { label, href? } or auto-generates from path.
 */
export default function Breadcrumb({ items }) {
  const location = useLocation();

  // Auto-generate if no items provided
  const crumbs = items || generateCrumbs(location.pathname);

  return (
    <nav className="flex items-center gap-1.5 text-[13px] font-sans">
      <Link to="/" className="text-stone-400 hover:text-gold transition-colors p-1 -ml-1 rounded hover:bg-gold-subtle/30">
        <Home size={14} />
      </Link>
      {crumbs.map((crumb, i) => (
        <span key={i} className="flex items-center gap-1.5">
          <ChevronRight size={12} className="text-stone-300" />
          {crumb.href && i < crumbs.length - 1 ? (
            <Link to={crumb.href} className="text-stone-400 hover:text-gold transition-colors">
              {crumb.label}
            </Link>
          ) : (
            <span className="text-stone-700 font-medium">{crumb.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

function generateCrumbs(pathname) {
  const segments = pathname.split('/').filter(Boolean);
  return segments.map((seg, i) => ({
    label: seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, ' '),
    href: '/' + segments.slice(0, i + 1).join('/'),
  }));
}
