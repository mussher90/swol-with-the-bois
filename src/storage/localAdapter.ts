import type { StorageAdapter } from './interface';
import type { Workout, Challenge } from '../types';

const SAMPLE_WORKOUTS: Workout[] = [
  {
    key: 'Alex|2026-12-02',
    person: 'Alex',
    date: '2026-12-02',
    workout: [
      {
        name: 'Bench Press',
        sets: [
          { kg: 80, reps: 8 },
          { kg: 80, reps: 8 },
          { kg: 80, reps: 7 },
        ],
      },
    ],
    updatedAt: '2026-12-02T10:15:00Z',
  },
  {
    key: 'Jordan|2026-12-01',
    person: 'Jordan',
    date: '2026-12-01',
    workout: [
      {
        name: 'Squat',
        sets: [
          { kg: 100, reps: 10 },
          { kg: 100, reps: 10 },
          { kg: 100, reps: 9 },
        ],
      },
    ],
    updatedAt: '2026-12-01T18:15:00Z',
  },
  {
    key: 'Sam|2026-12-03',
    person: 'Sam',
    date: '2026-12-03',
    workout: [
      {
        name: 'Deadlift',
        sets: [
          { kg: 120, reps: 5 },
          { kg: 120, reps: 5 },
        ],
      },
    ],
    updatedAt: '2026-12-03T12:10:00Z',
  },
  {
    key: 'Alex|2026-11-28',
    person: 'Alex',
    date: '2026-11-28',
    workout: [
      {
        name: 'Deadlift',
        sets: [
          { kg: 110, reps: 6 },
          { kg: 110, reps: 6 },
          { kg: 110, reps: 5 },
        ],
      },
    ],
    updatedAt: '2026-11-28T16:15:00Z',
  },
  {
    key: 'Alex|2026-11-30',
    person: 'Alex',
    date: '2026-11-30',
    workout: [
      {
        name: 'Bench Press',
        sets: [
          { kg: 75, reps: 10 },
          { kg: 75, reps: 10 },
          { kg: 75, reps: 9 },
        ],
      },
    ],
    updatedAt: '2026-11-30T10:15:00Z',
  },
];

const SAMPLE_CHALLENGES: Challenge[] = [
  {
    id: 'challenge-1',
    name: 'December Volume Challenge',
    metric: 'totalVolume',
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    participants: ['Alex', 'Jordan', 'Sam'],
    createdAt: '2026-11-30T12:00:00Z',
  },
  {
    id: 'challenge-2',
    name: 'Squat King',
    metric: 'exerciseBestWeight',
    exerciseName: 'Squat',
    startDate: '2026-12-01',
    endDate: '2026-12-15',
    participants: ['Alex', 'Jordan', 'Sam'],
    createdAt: '2026-11-30T12:00:00Z',
  },
];

export class LocalStorageAdapter implements StorageAdapter {
  private workoutsKey = 'swol-workouts';
  private challengesKey = 'swol-challenges';

  constructor() {
    this.initializeStorage();
  }

  private initializeStorage() {
    if (!localStorage.getItem(this.workoutsKey)) {
      localStorage.setItem(this.workoutsKey, JSON.stringify(SAMPLE_WORKOUTS));
    }
    if (!localStorage.getItem(this.challengesKey)) {
      localStorage.setItem(this.challengesKey, JSON.stringify(SAMPLE_CHALLENGES));
    }
  }

  async getAllWorkouts(): Promise<Workout[]> {
    const data = localStorage.getItem(this.workoutsKey);
    return data ? JSON.parse(data) : [];
  }

  async saveWorkout(workout: Omit<Workout, 'key' | 'updatedAt'>): Promise<Workout> {
    const workouts = await this.getAllWorkouts();
    const key = `${workout.person}|${workout.date}`;
    const now = new Date().toISOString();
    
    const newWorkout: Workout = {
      ...workout,
      key,
      updatedAt: now,
    };

    const index = workouts.findIndex(w => w.key === key);
    if (index !== -1) {
      workouts[index] = newWorkout;
    } else {
      workouts.push(newWorkout);
    }

    localStorage.setItem(this.workoutsKey, JSON.stringify(workouts));
    return newWorkout;
  }

  async deleteWorkout(person: string, date: string): Promise<void> {
    const workouts = await this.getAllWorkouts();
    const key = `${person}|${date}`;
    const filtered = workouts.filter(w => w.key !== key);
    localStorage.setItem(this.workoutsKey, JSON.stringify(filtered));
  }

  async getAllChallenges(): Promise<Challenge[]> {
    const data = localStorage.getItem(this.challengesKey);
    return data ? JSON.parse(data) : [];
  }

  async addChallenge(challenge: Omit<Challenge, 'id' | 'createdAt'>): Promise<Challenge> {
    const challenges = await this.getAllChallenges();
    const newChallenge: Challenge = {
      ...challenge,
      id: `challenge-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
    };
    challenges.push(newChallenge);
    localStorage.setItem(this.challengesKey, JSON.stringify(challenges));
    return newChallenge;
  }

  async updateChallenge(id: string, updates: Partial<Challenge>): Promise<Challenge> {
    const challenges = await this.getAllChallenges();
    const index = challenges.findIndex(c => c.id === id);
    if (index === -1) throw new Error('Challenge not found');
    
    challenges[index] = { ...challenges[index], ...updates };
    localStorage.setItem(this.challengesKey, JSON.stringify(challenges));
    return challenges[index];
  }

  async deleteChallenge(id: string): Promise<void> {
    const challenges = await this.getAllChallenges();
    const filtered = challenges.filter(c => c.id !== id);
    localStorage.setItem(this.challengesKey, JSON.stringify(filtered));
  }
}
