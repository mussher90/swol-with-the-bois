import { describe, it, expect } from 'vitest';
import {
  calculateVolume,
  calculateWorkoutVolume,
  calculateChallengeScores,
  getChallengeStatus,
  getDaysLeft,
} from './calculations';
import type { Workout, Challenge, ExerciseSet } from '../types';

describe('calculateVolume', () => {
  it('should calculate total volume for a set of exercise sets', () => {
    const sets: ExerciseSet[] = [
      { kg: 80, reps: 10 },
      { kg: 100, reps: 5 },
    ];

    const volume = calculateVolume(sets);
    expect(volume).toBe(80 * 10 + 100 * 5); // 800 + 500 = 1300
  });

  it('should return 0 for empty sets', () => {
    expect(calculateVolume([])).toBe(0);
  });
});

describe('calculateWorkoutVolume', () => {
  it('should calculate total volume for a workout', () => {
    const workout: Workout = {
      key: 'Alex|2026-12-01',
      person: 'Alex',
      date: '2026-12-01',
      workout: [
        {
          name: 'Bench Press',
          sets: [
            { kg: 80, reps: 10 },
            { kg: 80, reps: 10 },
          ],
        },
        {
          name: 'Squat',
          sets: [
            { kg: 100, reps: 5 },
          ],
        },
      ],
      updatedAt: '2026-12-01T10:00:00Z',
    };

    const volume = calculateWorkoutVolume(workout);
    expect(volume).toBe(80 * 10 + 80 * 10 + 100 * 5); // 800 + 800 + 500 = 2100
  });

  it('should return 0 for workout with no exercises', () => {
    const workout: Workout = {
      key: 'Alex|2026-12-01',
      person: 'Alex',
      date: '2026-12-01',
      workout: [],
      updatedAt: '2026-12-01T10:00:00Z',
    };

    expect(calculateWorkoutVolume(workout)).toBe(0);
  });
});

describe('calculateChallengeScores', () => {
  const baseWorkouts: Workout[] = [
    {
      key: 'Alex|2026-12-05',
      person: 'Alex',
      date: '2026-12-05',
      workout: [
        {
          name: 'Bench Press',
          sets: [{ kg: 80, reps: 10 }],
        },
      ],
      updatedAt: '2026-12-05T10:00:00Z',
    },
    {
      key: 'Jordan|2026-12-06',
      person: 'Jordan',
      date: '2026-12-06',
      workout: [
        {
          name: 'Squat',
          sets: [{ kg: 100, reps: 5 }],
        },
      ],
      updatedAt: '2026-12-06T10:00:00Z',
    },
    {
      key: 'Alex|2026-12-07',
      person: 'Alex',
      date: '2026-12-07',
      workout: [
        {
          name: 'Deadlift',
          sets: [{ kg: 120, reps: 3 }],
        },
      ],
      updatedAt: '2026-12-07T10:00:00Z',
    },
  ];

  it('should calculate totalVolume correctly', () => {
    const challenge: Challenge = {
      id: 'c1',
      name: 'Volume Challenge',
      metric: 'totalVolume',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      participants: ['Alex', 'Jordan'],
      createdAt: '2026-12-01T00:00:00Z',
    };

    const scores = calculateChallengeScores(challenge, baseWorkouts);
    
    expect(scores).toHaveLength(2);
    
    const alexScore = scores.find(s => s.person === 'Alex');
    const jordanScore = scores.find(s => s.person === 'Jordan');
    
    expect(alexScore?.score).toBe(80 * 10 + 120 * 3); // 1160
    expect(jordanScore?.score).toBe(100 * 5); // 500
    
    expect(alexScore?.rank).toBe(1);
    expect(jordanScore?.rank).toBe(2);
  });

  it('should calculate sessionCount correctly', () => {
    const challenge: Challenge = {
      id: 'c1',
      name: 'Session Challenge',
      metric: 'sessionCount',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      participants: ['Alex', 'Jordan'],
      createdAt: '2026-12-01T00:00:00Z',
    };

    const scores = calculateChallengeScores(challenge, baseWorkouts);
    
    const alexScore = scores.find(s => s.person === 'Alex');
    const jordanScore = scores.find(s => s.person === 'Jordan');
    
    expect(alexScore?.score).toBe(2); // Two workouts
    expect(jordanScore?.score).toBe(1); // One workout
    
    expect(alexScore?.rank).toBe(1);
    expect(jordanScore?.rank).toBe(2);
  });

  it('should calculate exerciseBestWeight correctly', () => {
    const workoutsWithMultipleWeights: Workout[] = [
      ...baseWorkouts,
      {
        key: 'Jordan|2026-12-08',
        person: 'Jordan',
        date: '2026-12-08',
        workout: [
          {
            name: 'Squat',
            sets: [{ kg: 120, reps: 5 }],
          },
        ],
        updatedAt: '2026-12-08T10:00:00Z',
      },
    ];

    const challenge: Challenge = {
      id: 'c1',
      name: 'Squat Challenge',
      metric: 'exerciseBestWeight',
      exerciseName: 'Squat',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      participants: ['Alex', 'Jordan'],
      createdAt: '2026-12-01T00:00:00Z',
    };

    const scores = calculateChallengeScores(challenge, workoutsWithMultipleWeights);
    
    const alexScore = scores.find(s => s.person === 'Alex');
    const jordanScore = scores.find(s => s.person === 'Jordan');
    
    expect(alexScore?.score).toBe(0); // Alex has no squats
    expect(jordanScore?.score).toBe(120); // Jordan's best squat
    
    expect(jordanScore?.rank).toBe(1);
    expect(alexScore?.rank).toBe(2);
  });

  it('should handle ties in ranking', () => {
    const tiedWorkouts: Workout[] = [
      {
        key: 'Alex|2026-12-05',
        person: 'Alex',
        date: '2026-12-05',
        workout: [
          {
            name: 'Bench Press',
            sets: [{ kg: 80, reps: 10 }],
          },
        ],
        updatedAt: '2026-12-05T10:00:00Z',
      },
      {
        key: 'Jordan|2026-12-06',
        person: 'Jordan',
        date: '2026-12-06',
        workout: [
          {
            name: 'Squat',
            sets: [{ kg: 80, reps: 10 }],
          },
        ],
        updatedAt: '2026-12-06T10:00:00Z',
      },
    ];

    const challenge: Challenge = {
      id: 'c1',
      name: 'Volume Challenge',
      metric: 'totalVolume',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      participants: ['Alex', 'Jordan'],
      createdAt: '2026-12-01T00:00:00Z',
    };

    const scores = calculateChallengeScores(challenge, tiedWorkouts);
    
    expect(scores[0].score).toBe(800);
    expect(scores[1].score).toBe(800);
    expect(scores[0].rank).toBe(1);
    expect(scores[1].rank).toBe(1);
  });
});

describe('getChallengeStatus', () => {
  it('should return "upcoming" for future challenges', () => {
    const challenge: Challenge = {
      id: 'c1',
      name: 'Test',
      metric: 'totalVolume',
      startDate: '2027-01-01',
      endDate: '2027-01-31',
      participants: ['Alex'],
      createdAt: '2026-12-01T00:00:00Z',
    };

    expect(getChallengeStatus(challenge)).toBe('upcoming');
  });

  it('should return "completed" for past challenges', () => {
    const challenge: Challenge = {
      id: 'c1',
      name: 'Test',
      metric: 'totalVolume',
      startDate: '2026-01-01',
      endDate: '2026-01-31',
      participants: ['Alex'],
      createdAt: '2026-01-01T00:00:00Z',
    };

    expect(getChallengeStatus(challenge)).toBe('completed');
  });

  it('should return "active" for current challenges', () => {
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const challenge: Challenge = {
      id: 'c1',
      name: 'Test',
      metric: 'totalVolume',
      startDate: yesterday.toISOString().split('T')[0],
      endDate: tomorrow.toISOString().split('T')[0],
      participants: ['Alex'],
      createdAt: yesterday.toISOString(),
    };

    expect(getChallengeStatus(challenge)).toBe('active');
  });
});

describe('getDaysLeft', () => {
  it('should return undefined for upcoming challenges', () => {
    const challenge: Challenge = {
      id: 'c1',
      name: 'Test',
      metric: 'totalVolume',
      startDate: '2027-01-01',
      endDate: '2027-01-31',
      participants: ['Alex'],
      createdAt: '2026-12-01T00:00:00Z',
    };

    expect(getDaysLeft(challenge)).toBeUndefined();
  });

  it('should return undefined for completed challenges', () => {
    const challenge: Challenge = {
      id: 'c1',
      name: 'Test',
      metric: 'totalVolume',
      startDate: '2026-01-01',
      endDate: '2026-01-31',
      participants: ['Alex'],
      createdAt: '2026-01-01T00:00:00Z',
    };

    expect(getDaysLeft(challenge)).toBeUndefined();
  });

  it('should return positive number for active challenges', () => {
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const inTenDays = new Date(now);
    inTenDays.setDate(inTenDays.getDate() + 10);

    const challenge: Challenge = {
      id: 'c1',
      name: 'Test',
      metric: 'totalVolume',
      startDate: yesterday.toISOString().split('T')[0],
      endDate: inTenDays.toISOString().split('T')[0],
      participants: ['Alex'],
      createdAt: yesterday.toISOString(),
    };

    const daysLeft = getDaysLeft(challenge);
    expect(daysLeft).toBeGreaterThan(0);
    expect(daysLeft).toBeLessThanOrEqual(11);
  });
});
