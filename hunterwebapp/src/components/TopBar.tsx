import React from 'react';

interface TopBarProps {
  title: string;
  onBack?: () => void;
  rightContent?: React.ReactNode;
}

const TopBar: React.FC<TopBarProps> = ({ title, onBack, rightContent }) => {
  return (
    <div className="topbar">
      {onBack && (
        <button className="topbar-back" onClick={onBack} aria-label="Go back">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
      )}
      <h1 className="topbar-title">{title}</h1>
      {rightContent && (
        <div className="topbar-actions">{rightContent}</div>
      )}
    </div>
  );
};

export default TopBar;
