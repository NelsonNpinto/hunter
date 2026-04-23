import { useState } from 'react';
import { Search, Filter, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Reusable filter bar.
 * filters: [{ key, label, options: [{value, label}] }]
 * onFilterChange: (filters) => {}
 */
export default function FilterBar({ filters = [], values = {}, onChange, onSearch, placeholder = 'Search...' }) {
  const [expanded, setExpanded] = useState(false);
  const [search, setSearch] = useState('');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onSearch) onSearch(search);
  };

  const handleClear = () => {
    onChange?.({});
    setSearch('');
    if (onSearch) onSearch('');
  };

  const activeCount = Object.values(values).filter(Boolean).length;

  return (
    <div className="bg-white rounded-xl shadow-card border border-stone-100 p-4 mb-6">
      <div className="flex items-center gap-3">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder={placeholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-stone-200 rounded-lg px-3 py-2 pl-9 font-sans text-sm text-stone-700 
              placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold/40 transition-all"
          />
        </form>

        {/* Filter Toggle */}
        {filters.length > 0 && (
          <button
            onClick={() => setExpanded(!expanded)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-sans font-medium transition-all ${
              expanded || activeCount > 0
                ? 'bg-gold-subtle text-gold-text border border-gold/20'
                : 'bg-white text-stone-600 border border-stone-200 hover:border-stone-300 hover:bg-stone-50'
            }`}
          >
            <Filter size={16} />
            Filters {activeCount > 0 && `(${activeCount})`}
          </button>
        )}
      </div>

      {/* Expanded Filters */}
      <AnimatePresence>
        {expanded && filters.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="pt-4 mt-4 border-t border-stone-100 flex flex-wrap items-center gap-4">
              {filters.map((group) => (
                <div key={group.key} className="flex items-center gap-2">
                  <label className="text-[11px] font-sans font-medium uppercase tracking-wider text-stone-400">
                    {group.label}
                  </label>
                  <select
                    value={values[group.key] || ''}
                    onChange={(e) => onChange?.({ ...values, [group.key]: e.target.value })}
                    className="border border-stone-200 rounded-lg px-3 py-2 font-sans text-sm text-stone-700 
                      focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold/40 transition-all"
                  >
                    <option value="">All</option>
                    {group.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              ))}

              {/* Clear */}
              {activeCount > 0 && (
                <button
                  onClick={handleClear}
                  className="ml-auto flex items-center gap-1 text-xs font-sans text-stone-400 hover:text-gold transition-colors"
                >
                  <X size={14} /> Clear all
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
