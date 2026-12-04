import { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { TabBar, type TabType } from './components/TabBar';
import { CalendarView } from './components/CalendarView';
import { DayView } from './components/DayView';
import { ChallengesView } from './components/ChallengesView';
import { LeaderboardView } from './components/LeaderboardView';
import { WelcomeScreen } from './components/WelcomeScreen';
import { initializeStorage } from './storage';
import './App.css';

const USER_KEY = 'swol-current-user';
const SHEETS_ENDPOINT_KEY = 'swol-sheets-endpoint';

function App() {
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('calendar');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [sheetsEndpoint, setSheetsEndpoint] = useState('');

  useEffect(() => {
    const storedUser = localStorage.getItem(USER_KEY);
    if (storedUser) {
      setCurrentUser(storedUser);
    }

    const storedEndpoint = localStorage.getItem(SHEETS_ENDPOINT_KEY);
    if (storedEndpoint) {
      setSheetsEndpoint(storedEndpoint);
      initializeStorage(storedEndpoint);
    } else {
      initializeStorage();
    }
  }, []);

  const handleSetUser = (name: string) => {
    localStorage.setItem(USER_KEY, name);
    setCurrentUser(name);
  };

  const handleDayClick = (date: string) => {
    setSelectedDate(date);
  };

  const handleBackToCalendar = () => {
    setSelectedDate(null);
  };

  const handleSaveSettings = () => {
    if (sheetsEndpoint.trim()) {
      localStorage.setItem(SHEETS_ENDPOINT_KEY, sheetsEndpoint.trim());
      initializeStorage(sheetsEndpoint.trim());
      alert('Google Sheets endpoint saved! The app will now sync with your shared sheet.');
    } else {
      localStorage.removeItem(SHEETS_ENDPOINT_KEY);
      initializeStorage();
      alert('Switched to local storage mode.');
    }
    setShowSettings(false);
  };

  if (!currentUser) {
    return <WelcomeScreen onSetUser={handleSetUser} />;
  }

  if (selectedDate) {
    return (
      <>
        <Header />
        <main className="main-content">
          <DayView
            date={selectedDate}
            currentUser={currentUser}
            onBack={handleBackToCalendar}
          />
        </main>
      </>
    );
  }

  return (
    <>
      <Header onSettingsClick={() => setShowSettings(true)} />
      
      <main className="main-content" role="main">
        <div role="tabpanel" aria-labelledby={`${activeTab}-tab`}>
          {activeTab === 'calendar' && (
            <CalendarView
              currentUser={currentUser}
              onDayClick={handleDayClick}
            />
          )}
          {activeTab === 'challenges' && (
            <ChallengesView currentUser={currentUser} />
          )}
          {activeTab === 'leaderboard' && (
            <LeaderboardView currentUser={currentUser} />
          )}
        </div>
      </main>

      <TabBar activeTab={activeTab} onTabChange={setActiveTab} />

      {showSettings && (
        <div className="modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="modal-content settings-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Settings</h3>
            
            <div className="settings-section">
              <label>
                <span className="label-text">Your Name</span>
                <input
                  type="text"
                  value={currentUser}
                  onChange={(e) => {
                    const newName = e.target.value.trim();
                    if (newName) {
                      localStorage.setItem(USER_KEY, newName);
                      setCurrentUser(newName);
                    }
                  }}
                />
              </label>
            </div>

            <div className="settings-section">
              <label>
                <span className="label-text">Google Sheets API Endpoint</span>
                <input
                  type="url"
                  value={sheetsEndpoint}
                  onChange={(e) => setSheetsEndpoint(e.target.value)}
                  placeholder="https://script.google.com/macros/s/..."
                />
              </label>
              <p className="settings-hint">
                Leave blank to use local storage. See SETUP.md for instructions.
              </p>
            </div>

            <div className="modal-actions">
              <button className="modal-save-btn" onClick={handleSaveSettings}>
                Save
              </button>
              <button className="modal-cancel-btn" onClick={() => setShowSettings(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default App;
