import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

export default function Breadcrumb({ items }) {
  const location = useLocation();
  const crumbs = items || generateCrumbs(location.pathname);

  return (
    <nav className="flex items-center gap-1.5 min-w-0 text-[14px]"
         style={{ fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif' }}>
      <Link
        to="/"
        className="inline-flex items-center justify-center w-8 h-8 rounded-[8px]
                   text-[#7a7a7a] no-underline transition-all duration-150
                   hover:text-[#1d1d1f] hover:bg-[#f0f0f0]"
      >
        <Home size={14} />
      </Link>

      {crumbs.map((crumb, index) => (
        <span
          key={`${crumb.label}-${index}`}
          className="flex items-center gap-1.5 min-w-0"
        >
          <ChevronRight size={12} className="text-[#7a7a7a] shrink-0" />
          {crumb.href && index < crumbs.length - 1 ? (
            <Link
              to={crumb.href}
              className="text-[#0066cc] no-underline tracking-[-0.224px] transition-colors duration-150
                         hover:text-[#0071e3]"
              style={{ fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif' }}
            >
              {crumb.label}
            </Link>
          ) : (
            <span className="text-[#1d1d1f] font-semibold tracking-[-0.224px]"
                  style={{ fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif' }}>
              {crumb.label}
            </span>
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
