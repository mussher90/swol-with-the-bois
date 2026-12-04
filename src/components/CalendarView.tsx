import { useState, useEffect } from 'react';
import { getMonthCalendar, getMonthName, getTodayStr } from '../utils/calendar';
import { getStorage } from '../storage';
import { calculateWorkoutVolume } from '../utils/calculations';
import type { Workout } from '../types';
import './CalendarView.css';

interface CalendarViewProps {
  currentUser: string;
  onDayClick: (date: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ currentUser, onDayClick }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [workouts, setWorkouts] = useState<Workout[]>([]);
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
      const allWorkouts = await storage.getAllWorkouts();
      setWorkouts(allWorkouts);
    } catch (error) {
      console.error('Failed to load workouts:', error);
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

  const userWorkoutsThisMonth = workouts.filter(workout => {
    if (workout.person !== currentUser) return false;
    const workoutDate = new Date(workout.date);
    return workoutDate.getFullYear() === year && workoutDate.getMonth() === month;
  });

  const totalSets = userWorkoutsThisMonth.reduce((sum, w) => {
    return sum + w.workout.reduce((s, ex) => s + ex.sets.length, 0);
  }, 0);

  const monthStats = {
    totalSets,
    totalVolume: userWorkoutsThisMonth.reduce((sum, w) => sum + calculateWorkoutVolume(w), 0),
    sessionCount: userWorkoutsThisMonth.length,
  };

  const userWorkouts = workouts.filter(w => w.person === currentUser);
  const daysWithWorkouts = new Set(userWorkouts.map(w => w.date));

  const recentWorkouts = [...userWorkouts]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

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

      {recentWorkouts.length > 0 && (
        <div className="recent-sessions">
          <h3 className="recent-title">Recent Workouts</h3>
          <div className="sessions-list">
            {recentWorkouts.map((workout, idx) => {
              const totalSets = workout.workout.reduce((sum, ex) => sum + ex.sets.length, 0);
              const volume = calculateWorkoutVolume(workout);
              return (
                <button
                  key={idx}
                  className="session-item"
                  onClick={() => onDayClick(workout.date)}
                >
                  <div className="session-header">
                    <span className="session-name">{workout.workout.map(ex => ex.name).join(', ')}</span>
                    <span className="session-date">{new Date(workout.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                  </div>
                  <div className="session-stats">
                    {totalSets} sets · {volume.toLocaleString('en-US', { maximumFractionDigits: 0 })} kg
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
