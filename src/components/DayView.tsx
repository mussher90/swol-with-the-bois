import { useState, useEffect } from 'react';
import { getStorage } from '../storage';
import { groupSetsByExercise, formatDate } from '../utils/calculations';
import type { WorkoutSet } from '../types';
import './DayView.css';

interface DayViewProps {
  date: string;
  currentUser: string;
  onBack: () => void;
}

interface Exercise {
  name: string;
  sets: Array<{ kg: number; reps: number; id: string }>;
  isExpanded: boolean;
}

const COMMON_EXERCISES = [
  'Bench Press', 'Squat', 'Deadlift', 'Overhead Press',
  'Barbell Row', 'Pull-ups', 'Dips', 'Romanian Deadlift'
];

export const DayView: React.FC<DayViewProps> = ({ date, currentUser, onBack }) => {
  const [loading, setLoading] = useState(true);
  const [sessionName, setSessionName] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [existingSets, setExistingSets] = useState<WorkoutSet[]>([]);
  const [lastSession, setLastSession] = useState<{ date: string; name: string } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'exercise' | 'workout'; target: string } | null>(null);
  const [allUserSets, setAllUserSets] = useState<WorkoutSet[]>([]);

  useEffect(() => {
    loadData();
  }, [date, currentUser]);

  const loadData = async () => {
    try {
      const storage = getStorage();
      const allSets = await storage.getAllSets();
      const userSets = allSets.filter(s => s.person === currentUser);
      setAllUserSets(userSets);
      
      const daySets = userSets.filter(s => s.date === date);
      setExistingSets(daySets);

      if (daySets.length > 0) {
        setSessionName(daySets[0].sessionName);
        
        const exerciseMap = groupSetsByExercise(daySets);
        const exs: Exercise[] = [];
        
        for (const [name, sets] of exerciseMap.entries()) {
          exs.push({
            name,
            sets: sets.map(s => ({ kg: s.kg, reps: s.reps, id: s.id })),
            isExpanded: false,
          });
        }
        
        setExercises(exs);
      } else {
        // Find last session
        const sortedSets = userSets
          .filter(s => s.date < date)
          .sort((a, b) => b.date.localeCompare(a.date));
        
        if (sortedSets.length > 0) {
          setLastSession({
            date: sortedSets[0].date,
            name: sortedSets[0].sessionName,
          });
        }
      }
    } catch (error) {
      console.error('Failed to load day data:', error);
    } finally {
      setLoading(false);
    }
  };

  const repeatLastSession = () => {
    if (!lastSession) return;
    
    const lastSets = allUserSets.filter(
      s => s.date === lastSession.date && s.sessionName === lastSession.name
    );
    
    setSessionName(lastSession.name);
    
    const exerciseMap = groupSetsByExercise(lastSets);
    const exs: Exercise[] = [];
    
    for (const [name, sets] of exerciseMap.entries()) {
      exs.push({
        name,
        sets: sets.map(s => ({ kg: s.kg, reps: s.reps, id: `new-${Date.now()}-${Math.random()}` })),
        isExpanded: false,
      });
    }
    
    setExercises(exs);
  };

  const addExercise = (name: string) => {
    const newEx: Exercise = {
      name,
      sets: [{ kg: 0, reps: 0, id: `new-${Date.now()}-${Math.random()}` }],
      isExpanded: true,
    };
    
    setExercises(prev => {
      return prev.map(e => ({ ...e, isExpanded: false })).concat(newEx);
    });
    
    setShowExercisePicker(false);
    setSearchQuery('');
  };

  const toggleExercise = (index: number) => {
    setExercises(prev => prev.map((e, i) => ({
      ...e,
      isExpanded: i === index ? !e.isExpanded : false,
    })));
  };

  const updateSet = (exerciseIndex: number, setIndex: number, field: 'kg' | 'reps', value: number) => {
    setExercises(prev => {
      const updated = [...prev];
      updated[exerciseIndex].sets[setIndex][field] = value;
      return updated;
    });
  };

  const addSet = (exerciseIndex: number) => {
    setExercises(prev => {
      const updated = [...prev];
      const lastSet = updated[exerciseIndex].sets[updated[exerciseIndex].sets.length - 1];
      updated[exerciseIndex].sets.push({
        kg: lastSet?.kg || 0,
        reps: lastSet?.reps || 0,
        id: `new-${Date.now()}-${Math.random()}`,
      });
      return updated;
    });
  };

  const deleteSet = (exerciseIndex: number, setIndex: number) => {
    setExercises(prev => {
      const updated = [...prev];
      updated[exerciseIndex].sets.splice(setIndex, 1);
      if (updated[exerciseIndex].sets.length === 0) {
        updated.splice(exerciseIndex, 1);
      }
      return updated;
    });
  };

  const confirmDeleteExercise = (index: number) => {
    setDeleteConfirm({ type: 'exercise', target: String(index) });
  };

  const deleteExercise = (index: number) => {
    setExercises(prev => prev.filter((_, i) => i !== index));
    setDeleteConfirm(null);
  };

  const saveWorkout = async () => {
    if (!sessionName.trim()) {
      alert('Please enter a session name');
      return;
    }

    if (exercises.length === 0) {
      alert('Add at least one exercise');
      return;
    }

    try {
      const storage = getStorage();
      
      // Delete existing sets for this day
      for (const set of existingSets) {
        await storage.deleteSet(set.id);
      }
      
      // Add all new sets
      for (const exercise of exercises) {
        for (const set of exercise.sets) {
          await storage.addSet({
            person: currentUser,
            date,
            sessionName: sessionName.trim(),
            exercise: exercise.name,
            kg: set.kg,
            reps: set.reps,
          });
        }
      }
      
      onBack();
    } catch (error) {
      console.error('Failed to save workout:', error);
      alert('Failed to save workout. Please try again.');
    }
  };

  const confirmDeleteWorkout = () => {
    setDeleteConfirm({ type: 'workout', target: date });
  };

  const deleteWorkout = async () => {
    try {
      const storage = getStorage();
      for (const set of existingSets) {
        await storage.deleteSet(set.id);
      }
      setDeleteConfirm(null);
      onBack();
    } catch (error) {
      console.error('Failed to delete workout:', error);
      alert('Failed to delete workout. Please try again.');
    }
  };

  const getLastTime = (exerciseName: string) => {
    const prevSets = allUserSets.filter(
      s => s.exercise === exerciseName && s.date < date
    ).sort((a, b) => b.date.localeCompare(a.date));
    
    if (prevSets.length === 0) return null;
    
    const lastDate = prevSets[0].date;
    const lastDaySets = prevSets.filter(s => s.date === lastDate);
    
    return {
      date: lastDate,
      sets: lastDaySets,
    };
  };

  const useLastTime = (exerciseIndex: number) => {
    const exercise = exercises[exerciseIndex];
    const lastTime = getLastTime(exercise.name);
    
    if (!lastTime) return;
    
    setExercises(prev => {
      const updated = [...prev];
      updated[exerciseIndex].sets = lastTime.sets.map(s => ({
        kg: s.kg,
        reps: s.reps,
        id: `new-${Date.now()}-${Math.random()}`,
      }));
      return updated;
    });
  };

  const totalSets = exercises.reduce((sum, e) => sum + e.sets.length, 0);
  const totalVolume = exercises.reduce((sum, e) => {
    return sum + e.sets.reduce((s, set) => s + (set.kg * set.reps), 0);
  }, 0);

  const filteredExercises = COMMON_EXERCISES.filter(e =>
    e.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="day-view">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="day-view">
      <div className="day-header">
        <button className="back-btn" onClick={onBack} aria-label="Back to calendar">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <h2 className="day-title">{formatDate(date)}</h2>
      </div>

      {existingSets.length === 0 && lastSession && (
        <button className="repeat-btn" onClick={repeatLastSession}>
          Repeat last session ({formatDate(lastSession.date)})
        </button>
      )}

      <div className="session-name-input">
        <label htmlFor="session-name">Session Name</label>
        <input
          id="session-name"
          type="text"
          value={sessionName}
          onChange={(e) => setSessionName(e.target.value)}
          placeholder="e.g., Morning Grind"
        />
      </div>

      <div className="exercises-section">
        {exercises.map((exercise, exerciseIdx) => {
          const lastTime = getLastTime(exercise.name);
          
          return (
            <div key={exerciseIdx} className="exercise-card">
              <button
                className="exercise-header"
                onClick={() => toggleExercise(exerciseIdx)}
              >
                <div className="exercise-info">
                  <span className="exercise-name">{exercise.name}</span>
                  <span className="exercise-summary">
                    {exercise.sets.length} sets · {exercise.sets.reduce((s, set) => s + (set.kg * set.reps), 0).toLocaleString('en-US', { maximumFractionDigits: 0 })} kg
                  </span>
                </div>
                <svg
                  className={`chevron ${exercise.isExpanded ? 'expanded' : ''}`}
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              {exercise.isExpanded && (
                <div className="exercise-content">
                  {lastTime && (
                    <div className="last-time-hint">
                      Last time: {formatDate(lastTime.date)}, {lastTime.sets.length} × {lastTime.sets[0]?.reps || 0} @ {lastTime.sets[0]?.kg || 0} kg
                      <button className="use-btn" onClick={() => useLastTime(exerciseIdx)}>
                        Use these
                      </button>
                    </div>
                  )}

                  <div className="sets-list">
                    {exercise.sets.map((set, setIdx) => (
                      <div key={set.id} className="set-row">
                        <span className="set-number">{setIdx + 1}</span>
                        <div className="set-inputs">
                          <input
                            type="number"
                            value={set.kg || ''}
                            onChange={(e) => updateSet(exerciseIdx, setIdx, 'kg', Number(e.target.value))}
                            placeholder="kg"
                            min="0"
                            step="2.5"
                            aria-label={`Set ${setIdx + 1} weight in kg`}
                          />
                          <span className="x-separator">×</span>
                          <input
                            type="number"
                            value={set.reps || ''}
                            onChange={(e) => updateSet(exerciseIdx, setIdx, 'reps', Number(e.target.value))}
                            placeholder="reps"
                            min="0"
                            aria-label={`Set ${setIdx + 1} reps`}
                          />
                        </div>
                        <button
                          className="delete-set-btn"
                          onClick={() => deleteSet(exerciseIdx, setIdx)}
                          aria-label="Delete set"
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="exercise-actions">
                    <button className="add-set-btn" onClick={() => addSet(exerciseIdx)}>
                      Add set
                    </button>
                    {exercise.sets.length > 1 && (
                      <button className="copy-last-btn" onClick={() => addSet(exerciseIdx)}>
                        Copy last set
                      </button>
                    )}
                    <button className="delete-exercise-btn" onClick={() => confirmDeleteExercise(exerciseIdx)}>
                      Delete exercise
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        <button className="add-exercise-btn" onClick={() => setShowExercisePicker(true)}>
          + Add Exercise
        </button>
      </div>

      {exercises.length > 0 && (
        <div className="session-totals">
          <div className="total-item">
            <span className="total-label">Total Sets:</span>
            <span className="total-value">{totalSets}</span>
          </div>
          <div className="total-item">
            <span className="total-label">Total Volume:</span>
            <span className="total-value">{totalVolume.toLocaleString('en-US', { maximumFractionDigits: 0 })} kg</span>
          </div>
        </div>
      )}

      <div className="day-actions">
        <button className="save-btn" onClick={saveWorkout}>
          Save Workout
        </button>
        {existingSets.length > 0 && (
          <button className="delete-workout-btn" onClick={confirmDeleteWorkout}>
            Delete Workout
          </button>
        )}
      </div>

      {showExercisePicker && (
        <div className="modal-overlay" onClick={() => setShowExercisePicker(false)}>
          <div className="modal-content exercise-picker" onClick={(e) => e.stopPropagation()}>
            <h3>Add Exercise</h3>
            <input
              type="text"
              className="exercise-search"
              placeholder="Search or type exercise name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
            />
            
            {searchQuery && !filteredExercises.some(e => e.toLowerCase() === searchQuery.toLowerCase()) && (
              <button className="exercise-option custom" onClick={() => addExercise(searchQuery)}>
                + Create "{searchQuery}"
              </button>
            )}
            
            <div className="exercise-options">
              {filteredExercises.map((ex) => (
                <button key={ex} className="exercise-option" onClick={() => addExercise(ex)}>
                  {ex}
                </button>
              ))}
            </div>
            
            <button className="modal-close-btn" onClick={() => setShowExercisePicker(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal-content confirm-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Confirm Delete</h3>
            <p>
              {deleteConfirm.type === 'workout'
                ? 'Are you sure you want to delete this entire workout?'
                : 'Are you sure you want to delete this exercise?'}
            </p>
            <div className="confirm-actions">
              <button
                className="confirm-btn delete"
                onClick={() => deleteConfirm.type === 'workout' ? deleteWorkout() : deleteExercise(Number(deleteConfirm.target))}
              >
                Delete
              </button>
              <button className="confirm-btn cancel" onClick={() => setDeleteConfirm(null)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
