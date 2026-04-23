import { useState } from 'react';

/**
 * Tab switcher component.
 * tabs: [{ key, label, count? }]
 */
export default function TabGroup({ tabs, children, defaultTab }) {
  const [active, setActive] = useState(defaultTab || tabs[0]?.key);

  return (
    <div>
      {/* Tab bar */}
      <div className="flex items-center border-b border-stone-200 mb-6 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActive(tab.key)}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-sans font-medium whitespace-nowrap border-b-2 transition-all duration-150 ${
              active === tab.key
                ? 'border-gold text-gold-dark'
                : 'border-transparent text-stone-400 hover:text-stone-600'
            }`}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className={`text-[10px] font-semibold rounded-full px-2 py-0.5 ${
                active === tab.key ? 'bg-gold-subtle text-gold-text' : 'bg-stone-100 text-stone-500'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Active panel */}
      {typeof children === 'function' ? children(active) : children}
    </div>
  );
}
