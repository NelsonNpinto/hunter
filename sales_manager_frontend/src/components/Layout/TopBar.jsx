import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import Breadcrumb from '../common/Breadcrumb';

export default function TopBar({ pendingCount, staleCount, breadcrumbItems }) {
  return (
    <header className="h-[52px] flex items-center justify-between gap-4 px-6
                       bg-[#f5f5f7]/80 backdrop-blur-sm text-[#1d1d1f] border-b border-[#e0e0e0]"
            style={{ fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif' }}>
      <Breadcrumb items={breadcrumbItems} />

      <div className="flex items-center gap-2 shrink-0">
        {pendingCount > 0 && (
          <Link
            to="/orders?status=PENDING_APPROVAL"
            className="inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full
                       text-[17px] font-normal tracking-[-0.374px] no-underline
                       bg-[#0066cc] text-white transition-transform duration-150
                       hover:scale-95 active:scale-95"
            style={{ fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif', lineHeight: 1.47 }}
          >
            <Bell size={14} />
            {pendingCount} Pending
          </Link>
        )}
        {staleCount > 0 && (
          <Link
            to="/leads?stale=true"
            className="inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full
                       text-[17px] font-normal tracking-[-0.374px] no-underline
                       bg-[#0066cc] text-white transition-transform duration-150
                       hover:scale-95 active:scale-95"
            style={{ fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif', lineHeight: 1.47 }}
          >
            {staleCount} Stale
          </Link>
        )}
      </div>
    </header>
  );
}
