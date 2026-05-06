import React from 'react';

interface TopBarProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightContent?: React.ReactNode;
}

const TopBar: React.FC<TopBarProps> = ({ title, subtitle, onBack, rightContent }) => {
  return (
    <div className="topbar">
      {onBack && (
        <button className="topbar-back" onClick={onBack} aria-label="Go back">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <h1 className="topbar-title" style={{ marginBottom: subtitle ? 1 : 0 }}>{title}</h1>
        {subtitle && (
          <p style={{ fontSize: 13, color: '#a3a3a3', fontWeight: 500, margin: 0, lineHeight: 1.2 }}>{subtitle}</p>
        )}
      </div>
      {rightContent && (
        <div className="topbar-actions">{rightContent}</div>
      )}
    </div>
  );
};

export default TopBar;
