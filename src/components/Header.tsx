import React from 'react';
import './Header.css';

interface HeaderProps {
  onSettingsClick?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onSettingsClick }) => {
  return (
    <header className="header">
      <div className="header-content">
        <h1 className="header-title">
          <svg className="lightning-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M13 2L3 14h8l-1 8 10-12h-8l1-8z" />
          </svg>
          <span className="header-title-text">
            Gettin' Swol With The Bois
          </span>
        </h1>
        {onSettingsClick && (
          <button 
            className="settings-btn" 
            onClick={onSettingsClick}
            aria-label="Settings"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 1v6m0 6v6m5.2-14.8l-4.2 4.2m-2 2l-4.2 4.2M23 12h-6m-6 0H1m17.8 5.2l-4.2-4.2m-2-2l-4.2-4.2" />
            </svg>
          </button>
        )}
      </div>
    </header>
  );
};
