import { useState, useEffect } from 'react';
import { getMonthCalendar, getMonthName, getTodayStr } from '../utils/calendar';
import { getStorage } from '../storage';
import { calculateVolume, groupSetsByDate, groupSetsBySession } from '../utils/calculations';
import type { WorkoutSet, WorkoutSession } from '../types';
import './CalendarView.css';

interface CalendarViewProps {
  currentUser: string;
  onDayClick: (date: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ currentUser, onDayClick }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [sets, setSets] = useState<WorkoutSet[]>([]);
  const [loading, setLoading] = useState(true);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const days = getMonthCalendar(year, month);
  const todayStr = getTodayStr();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const storage = getStorage();
      const allSets = await storage.getAllSets();
      setSets(allSets);
    } catch (error) {
      console.error('Failed to load sets:', error);
    } finally {
      setLoading(false);
    }
  };

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const userSetsThisMonth = sets.filter(set => {
    if (set.person !== currentUser) return false;
    const setDate = new Date(set.date);
    return setDate.getFullYear() === year && setDate.getMonth() === month;
  });

  const monthStats = {
    totalSets: userSetsThisMonth.length,
    totalVolume: calculateVolume(userSetsThisMonth),
    sessionCount: new Set(userSetsThisMonth.map(s => `${s.date}-${s.sessionName}`)).size,
  };

  const setsByDate = groupSetsByDate(sets.filter(s => s.person === currentUser));
  const daysWithWorkouts = new Set(Array.from(setsByDate.keys()));

  const recentSessions: WorkoutSession[] = [];
  const sessionMap = groupSetsBySession(
    sets
      .filter(s => s.person === currentUser)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  );
  
  for (const [, sessionSets] of Array.from(sessionMap.entries()).slice(0, 5)) {
    if (sessionSets.length > 0) {
      recentSessions.push({
        date: sessionSets[0].date,
        name: sessionSets[0].sessionName,
        sets: sessionSets,
      });
    }
  }

  if (loading) {
    return (
      <div className="calendar-view">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="calendar-view">
      <div className="calendar-header">
        <button className="month-nav-btn" onClick={goToPreviousMonth} aria-label="Previous month">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        
        <h2 className="month-title">
          {getMonthName(month)} {year}
        </h2>
        
        <button className="month-nav-btn" onClick={goToNextMonth} aria-label="Next month">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>

      <button className="today-btn" onClick={goToToday}>
        Today
      </button>

      <div className="calendar-grid" role="grid">
        <div className="weekday-header" role="row">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
            <div key={day} className="weekday-cell" role="columnheader">
              {day}
            </div>
          ))}
        </div>
        
        <div className="days-grid">
          {days.map((day, idx) => {
            const hasWorkout = daysWithWorkouts.has(day.dateStr);
            const isToday = day.dateStr === todayStr;
            
            return (
              <button
                key={idx}
                className={`day-cell ${!day.isCurrentMonth ? 'other-month' : ''} ${isToday ? 'today' : ''} ${hasWorkout ? 'has-workout' : ''}`}
                onClick={() => onDayClick(day.dateStr)}
                aria-label={`${day.date.getDate()} ${getMonthName(day.date.getMonth())}`}
                role="gridcell"
              >
                <span className="day-number">{day.date.getDate()}</span>
                {hasWorkout && <span className="workout-dot" aria-label="Has workout" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="month-stats">
        <h3 className="stats-title">This Month</h3>
        <div className="stats-grid">
          <div className="stat-item">
            <div className="stat-value">{monthStats.sessionCount}</div>
            <div className="stat-label">Sessions</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">{monthStats.totalSets}</div>
            <div className="stat-label">Sets</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">{monthStats.totalVolume.toLocaleString('en-US', { maximumFractionDigits: 0 })} kg</div>
            <div className="stat-label">Volume</div>
          </div>
        </div>
      </div>

      {recentSessions.length > 0 && (
        <div className="recent-sessions">
          <h3 className="recent-title">Recent Sessions</h3>
          <div className="sessions-list">
            {recentSessions.map((session, idx) => (
              <button
                key={idx}
                className="session-item"
                onClick={() => onDayClick(session.date)}
              >
                <div className="session-header">
                  <span className="session-name">{session.name}</span>
                  <span className="session-date">{new Date(session.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                </div>
                <div className="session-stats">
                  {session.sets.length} sets · {calculateVolume(session.sets).toLocaleString('en-US', { maximumFractionDigits: 0 })} kg
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
