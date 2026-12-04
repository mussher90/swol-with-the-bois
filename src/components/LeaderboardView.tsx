import { useState, useEffect } from 'react';
import { getStorage } from '../storage';
import { calculateChallengeScores } from '../utils/calculations';
import type { Challenge, ChallengeWithScores } from '../types';
import './LeaderboardView.css';

interface LeaderboardViewProps {
  currentUser: string;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({ currentUser }) => {
  const [challenges, setChallenges] = useState<ChallengeWithScores[]>([]);
  const [selectedChallenge, setSelectedChallenge] = useState<ChallengeWithScores | null>(null);
  const [loading, setLoading] = useState(true);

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

      const challengesWithScores: ChallengeWithScores[] = allChallenges.map(challenge => {
        const scores = calculateChallengeScores(challenge, allWorkouts);
        return {
          ...challenge,
          scores,
          status: 'active' as const,
        };
      });

      setChallenges(challengesWithScores);
      
      if (challengesWithScores.length > 0 && !selectedChallenge) {
        setSelectedChallenge(challengesWithScores[0]);
      }
    } catch (error) {
      console.error('Failed to load leaderboard:', error);
    } finally {
      setLoading(false);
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

  const getMetricLabel = (challenge: Challenge): string => {
    switch (challenge.metric) {
      case 'totalVolume':
        return 'Total Volume';
      case 'volumeGain':
        return 'Volume Gain';
      case 'sessionCount':
        return 'Sessions';
      case 'exerciseBestWeight':
        return `Best ${challenge.exerciseName}`;
      default:
        return '';
    }
  };

  if (loading) {
    return (
      <div className="leaderboard-view">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  if (challenges.length === 0) {
    return (
      <div className="leaderboard-view">
        <div className="empty-state">
          <p>No challenges yet. Create a challenge to see the leaderboard!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="leaderboard-view">
      <h2 className="leaderboard-title">Leaderboard</h2>

      <div className="challenge-selector">
        <label htmlFor="challenge-select" className="visually-hidden">
          Select Challenge
        </label>
        <select
          id="challenge-select"
          value={selectedChallenge?.id || ''}
          onChange={(e) => {
            const challenge = challenges.find(c => c.id === e.target.value);
            setSelectedChallenge(challenge || null);
          }}
        >
          {challenges.map(challenge => (
            <option key={challenge.id} value={challenge.id}>
              {challenge.name}
            </option>
          ))}
        </select>
      </div>

      {selectedChallenge && (
        <>
          <div className="challenge-details">
            <div className="detail-item">
              <span className="detail-label">Metric:</span>
              <span className="detail-value">{getMetricLabel(selectedChallenge)}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Period:</span>
              <span className="detail-value">
                {new Date(selectedChallenge.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(selectedChallenge.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </span>
            </div>
          </div>

          {selectedChallenge.scores.length > 0 && (
            <>
              <div className="podium" role="list" aria-label="Top 3 competitors">
                {selectedChallenge.scores.slice(0, 3).map((score, index) => (
                  <div
                    key={score.person}
                    className={`podium-place place-${index + 1} ${score.person === currentUser ? 'current-user' : ''}`}
                    role="listitem"
                  >
                    <div className="podium-rank">
                      {index === 0 && (
                        <>
                          <svg className="lightning-icon gold" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M13 2L3 14h8l-1 8 10-12h-8l1-8z" />
                          </svg>
                          <span className="rank-text">1st</span>
                        </>
                      )}
                      {index === 1 && <span className="rank-number">2nd</span>}
                      {index === 2 && <span className="rank-number">3rd</span>}
                    </div>
                    <div className="podium-person">
                      {score.person === currentUser ? 'You' : score.person}
                    </div>
                    <div className="podium-score">
                      {formatScore(score.score, selectedChallenge.metric)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rankings-list" role="list" aria-label="Complete rankings">
                {selectedChallenge.scores.map((score) => (
                    <div
                      key={score.person}
                      className={`ranking-row ${score.person === currentUser ? 'current-user' : ''}`}
                      role="listitem"
                    >
                      <span className="ranking-position">{score.rank}</span>
                      <span className="ranking-person">
                        {score.person === currentUser ? 'You' : score.person}
                        {score.person === currentUser && (
                          <span className="you-badge" aria-label="This is you">
                            (You)
                          </span>
                        )}
                      </span>
                      <span className="ranking-score">
                        {formatScore(score.score, selectedChallenge.metric)}
                      </span>
                    </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};
