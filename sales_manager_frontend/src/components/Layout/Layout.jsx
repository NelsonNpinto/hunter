import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import { useApi } from '../../hooks/useApi';

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const { data: stats } = useApi('/dashboard/stats');
  const sidebarWidth = collapsed ? 64 : 240;

  return (
    <div className="min-h-screen flex" style={{ background: '#f2f2f2' }}>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />

      <div
        className="flex-1 flex flex-col min-h-screen transition-[margin-left] duration-[250ms]"
        style={{ marginLeft: sidebarWidth }}
      >
        <div className="sticky top-0 z-30">
          <TopBar
            pendingCount={stats?.pending_approvals || 0}
            staleCount={stats?.stale_leads_count || 0}
          />
        </div>

        <main className="flex-1 overflow-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="px-[48px] py-[32px]"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
