import React, { useState, useEffect } from 'react';
import { getStorage } from '../storage';
import {
  calculateChallengeScores,
  getChallengeStatus,
  getDaysLeft,
} from '../utils/calculations';
import type { Challenge, ChallengeWithScores, Workout } from '../types';
import './ChallengesView.css';

interface ChallengesViewProps {
  currentUser: string;
}

export const ChallengesView: React.FC<ChallengesViewProps> = ({ currentUser }) => {
  const [challenges, setChallenges] = useState<ChallengeWithScores[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewChallenge, setShowNewChallenge] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const storage = getStorage();
      const [allChallenges, allWorkouts] = await Promise.all([
        storage.getAllChallenges(),
        storage.getAllWorkouts(),
      ]);

      setWorkouts(allWorkouts);

      const challengesWithScores: ChallengeWithScores[] = allChallenges.map(challenge => {
        const scores = calculateChallengeScores(challenge, allWorkouts);
        const status = getChallengeStatus(challenge);
        const daysLeft = getDaysLeft(challenge);

        return {
          ...challenge,
          scores,
          status,
          daysLeft,
        };
      });

      // Sort: active, upcoming, completed
      challengesWithScores.sort((a, b) => {
        const order = { active: 0, upcoming: 1, completed: 2 };
        return order[a.status] - order[b.status];
      });

      setChallenges(challengesWithScores);
    } catch (error) {
      console.error('Failed to load challenges:', error);
    } finally {
      setLoading(false);
    }
  };

  const getProgressPercentage = (challenge: ChallengeWithScores): number => {
    if (challenge.status === 'upcoming') return 0;
    
    const start = new Date(challenge.startDate);
    const end = new Date(challenge.endDate);
    const now = new Date();
    
    if (challenge.status === 'completed') return 100;
    
    const total = end.getTime() - start.getTime();
    const elapsed = now.getTime() - start.getTime();
    return Math.min(100, Math.max(0, (elapsed / total) * 100));
  };

  const getMetricLabel = (challenge: Challenge): string => {
    switch (challenge.metric) {
      case 'totalVolume':
        return 'Total Volume (kg)';
      case 'volumeGain':
        return 'Volume Gain (%)';
      case 'sessionCount':
        return 'Sessions';
      case 'exerciseBestWeight':
        return `Best ${challenge.exerciseName} (kg)`;
      default:
        return '';
    }
  };

  const formatScore = (score: number, metric: Challenge['metric']): string => {
    if (metric === 'volumeGain') {
      return `${score > 0 ? '+' : ''}${score}%`;
    }
    if (metric === 'totalVolume' || metric === 'exerciseBestWeight') {
      return `${score.toFixed(0)} kg`;
    }
    return score.toString();
  };

  if (loading) {
    return (
      <div className="challenges-view">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="challenges-view">
      <div className="challenges-header">
        <h2 className="challenges-title">Challenges</h2>
        <button className="new-challenge-btn" onClick={() => setShowNewChallenge(true)}>
          + New
        </button>
      </div>

      {challenges.length === 0 ? (
        <div className="empty-state">
          <p>No challenges yet. Create one to compete with the bois!</p>
        </div>
      ) : (
        <div className="challenges-list">
          {challenges.map((challenge) => {
            const userScore = challenge.scores.find(s => s.person === currentUser);
            const leader = challenge.scores[0];
            const progress = getProgressPercentage(challenge);

            return (
              <div key={challenge.id} className={`challenge-card ${challenge.status}`}>
                <div className="challenge-card-header">
                  <div className="challenge-info">
                    <h3 className="challenge-name">{challenge.name}</h3>
                    <span className={`challenge-status-badge ${challenge.status}`}>
                      {challenge.status}
                      {challenge.daysLeft !== undefined && ` · ${challenge.daysLeft}d left`}
                    </span>
                  </div>
                </div>

                <div className="challenge-metric">
                  {getMetricLabel(challenge)}
                </div>

                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${progress}%` }}
                    role="progressbar"
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  />
                </div>

                <div className="challenge-scores">
                  <div className="score-row leader">
                    <span className="score-rank">1st</span>
                    <span className="score-person">{leader.person}</span>
                    <span className="score-value">{formatScore(leader.score, challenge.metric)}</span>
                  </div>

                  {userScore && userScore.rank > 1 && (
                    <div className="score-row user">
                      <span className="score-rank">{userScore.rank}{userScore.rank === 2 ? 'nd' : userScore.rank === 3 ? 'rd' : 'th'}</span>
                      <span className="score-person">You</span>
                      <span className="score-value">{formatScore(userScore.score, challenge.metric)}</span>
                    </div>
                  )}
                </div>

                <div className="challenge-dates">
                  {new Date(challenge.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(challenge.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showNewChallenge && (
        <NewChallengeModal
          onClose={() => setShowNewChallenge(false)}
          onSave={loadData}
          participants={Array.from(new Set(workouts.map(w => w.person)))}
        />
      )}
    </div>
  );
};

interface NewChallengeModalProps {
  onClose: () => void;
  onSave: () => void;
  participants: string[];
}

const NewChallengeModal: React.FC<NewChallengeModalProps> = ({ onClose, onSave, participants }) => {
  const [name, setName] = useState('');
  const [metric, setMetric] = useState<Challenge['metric']>('totalVolume');
  const [exerciseName, setExerciseName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>(participants);

  const toggleParticipant = (person: string) => {
    setSelectedParticipants(prev =>
      prev.includes(person)
        ? prev.filter(p => p !== person)
        : [...prev, person]
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      alert('Please enter a challenge name');
      return;
    }

    if (metric === 'exerciseBestWeight' && !exerciseName.trim()) {
      alert('Please enter an exercise name');
      return;
    }

    if (!startDate || !endDate) {
      alert('Please select start and end dates');
      return;
    }

    if (new Date(startDate) >= new Date(endDate)) {
      alert('End date must be after start date');
      return;
    }

    if (selectedParticipants.length === 0) {
      alert('Select at least one participant');
      return;
    }

    try {
      const storage = getStorage();
      await storage.addChallenge({
        name: name.trim(),
        metric,
        exerciseName: metric === 'exerciseBestWeight' ? exerciseName.trim() : undefined,
        startDate,
        endDate,
        participants: selectedParticipants,
      });

      onSave();
      onClose();
    } catch (error) {
      console.error('Failed to create challenge:', error);
      alert('Failed to create challenge. Please try again.');
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content new-challenge-modal" onClick={(e) => e.stopPropagation()}>
        <h3>New Challenge</h3>

        <label>
          <span className="label-text">Challenge Name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., December Volume Challenge"
          />
        </label>

        <label>
          <span className="label-text">Metric</span>
          <select value={metric} onChange={(e) => setMetric(e.target.value as Challenge['metric'])}>
            <option value="totalVolume">Total Volume</option>
            <option value="volumeGain">% Volume Gain vs Last Period</option>
            <option value="sessionCount">Number of Sessions</option>
            <option value="exerciseBestWeight">Exercise Best Weight</option>
          </select>
        </label>

        {metric === 'exerciseBestWeight' && (
          <label>
            <span className="label-text">Exercise Name</span>
            <input
              type="text"
              value={exerciseName}
              onChange={(e) => setExerciseName(e.target.value)}
              placeholder="e.g., Squat"
            />
          </label>
        )}

        <label>
          <span className="label-text">Start Date</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </label>

        <label>
          <span className="label-text">End Date</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </label>

        <div className="participants-section">
          <span className="label-text">Participants</span>
          <div className="participants-list">
            {participants.map(person => (
              <label key={person} className="participant-checkbox">
                <input
                  type="checkbox"
                  checked={selectedParticipants.includes(person)}
                  onChange={() => toggleParticipant(person)}
                />
                <span>{person}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="modal-actions">
          <button className="modal-save-btn" onClick={handleSave}>
            Create Challenge
          </button>
          <button className="modal-cancel-btn" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
