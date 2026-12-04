import { useState, useEffect } from 'react';
import { getStorage } from '../storage';
import { formatDate } from '../utils/calculations';
import type { WorkoutExercise, Workout, ExerciseHistory } from '../types';
import './DayView.css';

interface DayViewProps {
  date: string;
  currentUser: string;
  onBack: () => void;
}

interface ExerciseUI {
  name: string;
  sets: Array<{ kg: number; reps: number; id: string }>;
  isExpanded: boolean;
}

const COMMON_EXERCISES = [
  'Bench Press', 'Squat', 'Deadlift', 'Overhead Press',
  'Barbell Row', 'Pull-ups', 'Dips', 'Romanian Deadlift'
];

type SaveState = 'unsaved' | 'saving' | 'saved' | 'error';

export const DayView: React.FC<DayViewProps> = ({ date, currentUser, onBack }) => {
  const [loading, setLoading] = useState(true);
  const [exercises, setExercises] = useState<ExerciseUI[]>([]);
  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [allWorkouts, setAllWorkouts] = useState<Workout[]>([]);
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'exercise' | 'workout'; target: string } | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [originalWorkout, setOriginalWorkout] = useState<WorkoutExercise[] | null>(null);

  const draftKey = `swol-draft-${currentUser}-${date}`;

  useEffect(() => {
    loadData();
  }, [date, currentUser]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveState === 'unsaved') {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveState]);

  const loadData = async () => {
    try {
      const storage = getStorage();
      const allWorkouts = await storage.getAllWorkouts();
      setAllWorkouts(allWorkouts);
      
      const existingWorkout = allWorkouts.find(
        w => w.person === currentUser && w.date === date
      );

      const draftData = localStorage.getItem(draftKey);
      if (draftData) {
        const draft = JSON.parse(draftData);
        setExercises(draft);
        setOriginalWorkout(existingWorkout?.workout || null);
        setSaveState('unsaved');
      } else if (existingWorkout) {
        const exs: ExerciseUI[] = existingWorkout.workout.map(ex => ({
          name: ex.name,
          sets: ex.sets.map((s, i) => ({ ...s, id: `${ex.name}-${i}` })),
          isExpanded: false,
        }));
        setExercises(exs);
        setOriginalWorkout(existingWorkout.workout);
        setSaveState('saved');
      } else {
        setExercises([]);
        setOriginalWorkout(null);
        setSaveState('saved');
      }
    } catch (error) {
      console.error('Failed to load day data:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveDraft = (newExercises: ExerciseUI[]) => {
    localStorage.setItem(draftKey, JSON.stringify(newExercises));
    setSaveState('unsaved');
  };

  const addExercise = (name: string) => {
    const newEx: ExerciseUI = {
      name,
      sets: [{ kg: 0, reps: 0, id: `new-${Date.now()}-${Math.random()}` }],
      isExpanded: true,
    };
    
    const newExercises = exercises.map(e => ({ ...e, isExpanded: false })).concat(newEx);
    setExercises(newExercises);
    saveDraft(newExercises);
    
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
    const newExercises = [...exercises];
    newExercises[exerciseIndex].sets[setIndex][field] = value;
    setExercises(newExercises);
    saveDraft(newExercises);
  };

  const addSet = (exerciseIndex: number) => {
    const newExercises = [...exercises];
    const lastSet = newExercises[exerciseIndex].sets[newExercises[exerciseIndex].sets.length - 1];
    newExercises[exerciseIndex].sets.push({
      kg: lastSet?.kg || 0,
      reps: lastSet?.reps || 0,
      id: `new-${Date.now()}-${Math.random()}`,
    });
    setExercises(newExercises);
    saveDraft(newExercises);
  };

  const deleteSet = (exerciseIndex: number, setIndex: number) => {
    const newExercises = [...exercises];
    newExercises[exerciseIndex].sets.splice(setIndex, 1);
    if (newExercises[exerciseIndex].sets.length === 0) {
      newExercises.splice(exerciseIndex, 1);
    }
    setExercises(newExercises);
    saveDraft(newExercises);
  };

  const confirmDeleteExercise = (index: number) => {
    setDeleteConfirm({ type: 'exercise', target: String(index) });
  };

  const deleteExercise = (index: number) => {
    const newExercises = exercises.filter((_, i) => i !== index);
    setExercises(newExercises);
    saveDraft(newExercises);
    setDeleteConfirm(null);
  };

  const saveWorkout = async () => {
    if (exercises.length === 0) {
      alert('Add at least one exercise');
      return;
    }

    setSaveState('saving');
    setSaveError(null);

    try {
      const storage = getStorage();
      
      const workout: WorkoutExercise[] = exercises.map(ex => ({
        name: ex.name,
        sets: ex.sets.map(s => ({ kg: s.kg, reps: s.reps })),
      }));

      await storage.saveWorkout({
        person: currentUser,
        date,
        workout,
      });

      localStorage.removeItem(draftKey);
      setOriginalWorkout(workout);
      setSaveState('saved');
      
      setTimeout(() => {
        onBack();
      }, 500);
    } catch (error) {
      console.error('Failed to save workout:', error);
      setSaveState('error');
      setSaveError(error instanceof Error ? error.message : 'Failed to save workout');
    }
  };

  const confirmDeleteWorkout = () => {
    setDeleteConfirm({ type: 'workout', target: date });
  };

  const deleteWorkout = async () => {
    try {
      const storage = getStorage();
      await storage.deleteWorkout(currentUser, date);
      localStorage.removeItem(draftKey);
      setDeleteConfirm(null);
      onBack();
    } catch (error) {
      console.error('Failed to delete workout:', error);
      alert('Failed to delete workout. Please try again.');
    }
  };

  const getLastTime = (exerciseName: string): ExerciseHistory | null => {
    const prevWorkouts = allWorkouts
      .filter(w => w.person === currentUser && w.date < date)
      .sort((a, b) => b.date.localeCompare(a.date));
    
    for (const workout of prevWorkouts) {
      const exercise = workout.workout.find(ex => ex.name === exerciseName);
      if (exercise) {
        return {
          date: workout.date,
          sets: exercise.sets,
        };
      }
    }
    
    return null;
  };

  const useLastTime = (exerciseIndex: number) => {
    const exercise = exercises[exerciseIndex];
    const lastTime = getLastTime(exercise.name);
    
    if (!lastTime) return;
    
    const newExercises = [...exercises];
    newExercises[exerciseIndex].sets = lastTime.sets.map((s, i) => ({
      kg: s.kg,
      reps: s.reps,
      id: `new-${Date.now()}-${i}`,
    }));
    setExercises(newExercises);
    saveDraft(newExercises);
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

      {originalWorkout && (
        <div className="day-actions">
          <button className="delete-workout-btn" onClick={confirmDeleteWorkout}>
            Delete Workout
          </button>
        </div>
      )}

      {exercises.length > 0 && (
        <div className="save-workout-container">
          <button 
            className={`save-workout-btn ${saveState}`}
            onClick={saveWorkout}
            disabled={saveState === 'saving'}
          >
            {saveState === 'unsaved' && 'Save Workout (Unsaved changes)'}
            {saveState === 'saving' && 'Saving...'}
            {saveState === 'saved' && 'Saved'}
            {saveState === 'error' && 'Retry Save'}
          </button>
          {saveError && <div className="save-error">{saveError}</div>}
        </div>
      )}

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
