import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

export default function Breadcrumb({ items }) {
  const location = useLocation();
  const crumbs = items || generateCrumbs(location.pathname);

  return (
    <nav className="flex items-center gap-1.5 min-w-0 text-[13px]">
      <Link
        to="/"
        className="inline-flex items-center justify-center w-7 h-7 rounded-lg
                   text-txt-faint no-underline transition-all duration-150
                   hover:text-gold-dim hover:bg-gold-subtle"
      >
        <Home size={14} />
      </Link>

      {crumbs.map((crumb, index) => (
        <span
          key={`${crumb.label}-${index}`}
          className="flex items-center gap-1.5 min-w-0"
        >
          <ChevronRight size={12} className="text-[#d6d3d1] shrink-0" />
          {crumb.href && index < crumbs.length - 1 ? (
            <Link
              to={crumb.href}
              className="text-[#78716c] no-underline transition-colors duration-150
                         hover:text-gold-dim"
            >
              {crumb.label}
            </Link>
          ) : (
            <span className="text-[#44403c] font-semibold">{crumb.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

function generateCrumbs(pathname) {
  const segments = pathname.split('/').filter(Boolean);
  return segments.map((segment, index) => ({
    label: segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, ' '),
    href: `/${segments.slice(0, index + 1).join('/')}`,
  }));
}
