import React, { useState } from 'react';
import './WelcomeScreen.css';

interface WelcomeScreenProps {
  onSetUser: (name: string) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onSetUser }) => {
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onSetUser(name.trim());
    }
  };

  return (
    <div className="welcome-screen">
      <div className="welcome-content">
        <svg className="welcome-logo" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M13 2L3 14h8l-1 8 10-12h-8l1-8z" />
        </svg>
        
        <h1 className="welcome-title">
          Gettin' Swol With The Bois
        </h1>
        
        <p className="welcome-subtitle">
          Track your gains and compete with your crew
        </p>

        <form className="welcome-form" onSubmit={handleSubmit}>
          <label htmlFor="user-name" className="visually-hidden">
            Your Name
          </label>
          <input
            id="user-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
            autoFocus
            required
          />
          <button type="submit" disabled={!name.trim()}>
            Let's Go
          </button>
        </form>
      </div>
    </div>
  );
};
