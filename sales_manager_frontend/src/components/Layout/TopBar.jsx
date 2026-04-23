import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import Breadcrumb from '../common/Breadcrumb';

/**
 * Top bar — fixed, right of sidebar.
 */
export default function TopBar({ pendingCount, staleCount, breadcrumbItems }) {
  return (
    <header className="h-14 bg-white/80 backdrop-blur-sm border-b border-stone-100 flex items-center justify-between px-6 gap-4">
      {/* Left: Breadcrumb */}
      <Breadcrumb items={breadcrumbItems} />

      {/* Right: quick stats */}
      <div className="flex items-center gap-2">
        {pendingCount > 0 && (
          <Link
            to="/orders?status=PENDING_APPROVAL"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-warning-bg text-warning text-[11px] font-sans font-semibold hover:bg-amber-100 transition-all"
          >
            <Bell size={12} />
            {pendingCount} Pending
          </Link>
        )}
        {staleCount > 0 && (
          <Link
            to="/leads?stale=true"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-danger-bg text-danger text-[11px] font-sans font-semibold hover:bg-red-100 transition-all"
          >
            {staleCount} Stale
          </Link>
        )}
      </div>
    </header>
  );
}
