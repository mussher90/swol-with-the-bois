import React from 'react';
import './TabBar.css';

export type TabType = 'calendar' | 'challenges' | 'leaderboard';

interface TabBarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export const TabBar: React.FC<TabBarProps> = ({ activeTab, onTabChange }) => {
  return (
    <nav className="tab-bar" role="tablist">
      <button
        className={`tab-btn ${activeTab === 'calendar' ? 'active' : ''}`}
        onClick={() => onTabChange('calendar')}
        role="tab"
        aria-selected={activeTab === 'calendar'}
        aria-label="Calendar"
      >
        <svg className="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
        <span className="tab-label">Calendar</span>
      </button>

      <button
        className={`tab-btn ${activeTab === 'challenges' ? 'active' : ''}`}
        onClick={() => onTabChange('challenges')}
        role="tab"
        aria-selected={activeTab === 'challenges'}
        aria-label="Challenges"
      >
        <svg className="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="8" r="7" />
          <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
        </svg>
        <span className="tab-label">Challenges</span>
      </button>

      <button
        className={`tab-btn ${activeTab === 'leaderboard' ? 'active' : ''}`}
        onClick={() => onTabChange('leaderboard')}
        role="tab"
        aria-selected={activeTab === 'leaderboard'}
        aria-label="Leaderboard"
      >
        <svg className="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
        <span className="tab-label">Leaderboard</span>
      </button>
    </nav>
  );
};
