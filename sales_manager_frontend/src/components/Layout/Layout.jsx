import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import { useApi } from '../../hooks/useApi';

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  // Fetch dashboard stats for TopBar quick counters
  const { data: stats } = useApi('/dashboard/stats');

  const sidebarWidth = collapsed ? 56 : 240;

  return (
    <div className="min-h-screen bg-app flex">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />

      {/* Main content — offset by sidebar */}
      <div
        className="flex-1 flex flex-col min-h-screen transition-all duration-[250ms]"
        style={{ marginLeft: sidebarWidth }}
      >
        <div className="sticky top-0 z-30">
          <TopBar
            pendingCount={stats?.pending_approvals || 0}
            staleCount={stats?.stale_leads_count || 0}
          />
        </div>

        {/* Page content with route transition */}
        <main className="flex-1 overflow-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="p-8 max-w-[1400px] mx-auto"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
