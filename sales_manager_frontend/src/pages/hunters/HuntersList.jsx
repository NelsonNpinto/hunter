import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Target, Phone, Mail, ClipboardList } from 'lucide-react';
import { motion } from 'framer-motion';
import { useApi } from '../../hooks/useApi';

import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';

export default function HuntersList() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  
  const { data: huntersData, loading } = useApi('/hunters', { search: searchQuery || undefined });

  useEffect(() => { document.title = 'Hunters — StackLogix Sales Manager'; }, []);

  const hunters = Array.isArray(huntersData?.items) ? huntersData.items : [];

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif font-bold text-3xl text-stone-800">Hunters</h1>
      </div>

      <FilterBar
        onSearch={(s) => setSearchQuery(s)}
        placeholder="Search hunter by name, phone, or region..."
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1,2,3,4].map(i => <div key={i} className="h-[220px] rounded-lg bg-shimmer animate-shimmer" />)}
        </div>
      ) : (
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          initial="hidden"
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.05 } } }}
        >
          {hunters.map((hunter) => {
            const workloadPct = hunter.capacity > 0 ? (hunter.current_lead_count / hunter.capacity) * 100 : 0;
            const workloadColor = workloadPct < 70 ? 'bg-success' : workloadPct <= 90 ? 'bg-warning' : 'bg-danger';

            return (
              <motion.div
                key={hunter.hunter_id}
                variants={{ hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } } }}
                onClick={() => navigate(`/hunters/${hunter.hunter_id}`)}
                className="bg-white border border-default rounded-lg shadow-card hover:shadow-elevated hover:border-gold transition-all duration-200 cursor-pointer p-5 flex flex-col h-full group"
              >
                {/* Header Profile */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-surface-muted border border-default flex items-center justify-center text-lg font-serif font-bold text-stone-600 group-hover:bg-gold-subtle group-hover:text-gold transition-colors">
                      {hunter.name?.charAt(0) || 'H'}
                    </div>
                    <div>
                      <h3 className="font-sans font-semibold text-stone-800 text-sm group-hover:text-gold transition-colors">{hunter.name}</h3>
                      <Badge type="availability" label={hunter.availability_status || 'AVAILABLE'} className="mt-1" />
                    </div>
                  </div>
                </div>

                {/* Info Text */}
                <div className="space-y-1.5 mb-4 flex-1 text-[13px] font-sans text-stone-600">
                  {hunter.region && <div className="flex items-center gap-2"><MapPin size={13} className="text-stone-400 shrink-0" /><span className="truncate">{hunter.region}</span></div>}
                  {hunter.specialization && <div className="flex items-center gap-2"><span className="text-stone-400 text-xs shrink-0">✦</span><span className="truncate">{hunter.specialization}</span></div>}
                  {hunter.phone && <div className="flex items-center gap-2"><Phone size={13} className="text-stone-400 shrink-0" /><span>{hunter.phone}</span></div>}
                  {hunter.current_order_count > 0 && (
                    <div className="flex items-center gap-2 text-warning font-medium">
                      <ClipboardList size={13} className="shrink-0" />
                      <span>{hunter.current_order_count} pending {hunter.current_order_count === 1 ? 'order' : 'orders'}</span>
                    </div>
                  )}
                </div>

                {/* Workload Gauge */}
                <div className="mt-auto pt-3 border-t border-default/50">
                  <div className="flex justify-between items-center mb-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-sans font-medium uppercase tracking-widest text-stone-500">
                      <Target size={12} /> Workload
                    </div>
                    <span className="font-mono text-xs font-semibold text-stone-700">
                      {hunter.current_lead_count}/{hunter.capacity}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-surface-muted overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${workloadColor}`} style={{ width: `${Math.min(workloadPct, 100)}%` }} />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
}
