import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import Breadcrumb from '../common/Breadcrumb';

export default function TopBar({ pendingCount, staleCount, breadcrumbItems }) {
  return (
    <header className="h-14 flex items-center justify-between gap-4 px-6
                       bg-white/[0.92] border-b border-border backdrop-blur-sm shadow-topbar">
      <Breadcrumb items={breadcrumbItems} />

      <div className="flex items-center gap-2 shrink-0">
        {pendingCount > 0 && (
          <Link
            to="/orders?status=PENDING_APPROVAL"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill
                       text-[11px] font-bold tracking-[0.03em] no-underline
                       bg-warning-bg text-warning transition-[filter] duration-150
                       hover:brightness-95"
          >
            <Bell size={12} />
            {pendingCount} Pending
          </Link>
        )}
        {staleCount > 0 && (
          <Link
            to="/leads?stale=true"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill
                       text-[11px] font-bold tracking-[0.03em] no-underline
                       bg-danger-bg text-danger transition-[filter] duration-150
                       hover:brightness-95"
          >
            {staleCount} Stale
          </Link>
        )}
      </div>
    </header>
  );
}
