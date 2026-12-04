import type { StorageAdapter } from './interface';
import type { WorkoutSet, Challenge } from '../types';

const SAMPLE_SETS: WorkoutSet[] = [
  {
    id: 'set-1',
    person: 'Alex',
    date: '2026-12-02',
    sessionName: 'Morning Grind',
    exercise: 'Bench Press',
    kg: 80,
    reps: 8,
    createdAt: '2026-12-02T10:00:00Z',
    updatedAt: '2026-12-02T10:00:00Z',
  },
  {
    id: 'set-2',
    person: 'Alex',
    date: '2026-12-02',
    sessionName: 'Morning Grind',
    exercise: 'Bench Press',
    kg: 80,
    reps: 8,
    createdAt: '2026-12-02T10:05:00Z',
    updatedAt: '2026-12-02T10:05:00Z',
  },
  {
    id: 'set-3',
    person: 'Alex',
    date: '2026-12-02',
    sessionName: 'Morning Grind',
    exercise: 'Bench Press',
    kg: 80,
    reps: 7,
    createdAt: '2026-12-02T10:10:00Z',
    updatedAt: '2026-12-02T10:10:00Z',
  },
  {
    id: 'set-4',
    person: 'Jordan',
    date: '2026-12-01',
    sessionName: 'Evening Session',
    exercise: 'Squat',
    kg: 100,
    reps: 10,
    createdAt: '2026-12-01T18:00:00Z',
    updatedAt: '2026-12-01T18:00:00Z',
  },
  {
    id: 'set-5',
    person: 'Jordan',
    date: '2026-12-01',
    sessionName: 'Evening Session',
    exercise: 'Squat',
    kg: 100,
    reps: 10,
    createdAt: '2026-12-01T18:05:00Z',
    updatedAt: '2026-12-01T18:05:00Z',
  },
  {
    id: 'set-6',
    person: 'Jordan',
    date: '2026-12-01',
    sessionName: 'Evening Session',
    exercise: 'Squat',
    kg: 100,
    reps: 9,
    createdAt: '2026-12-01T18:10:00Z',
    updatedAt: '2026-12-01T18:10:00Z',
  },
  {
    id: 'set-7',
    person: 'Sam',
    date: '2026-12-03',
    sessionName: 'Deadlift Day',
    exercise: 'Deadlift',
    kg: 120,
    reps: 5,
    createdAt: '2026-12-03T12:00:00Z',
    updatedAt: '2026-12-03T12:00:00Z',
  },
  {
    id: 'set-8',
    person: 'Sam',
    date: '2026-12-03',
    sessionName: 'Deadlift Day',
    exercise: 'Deadlift',
    kg: 120,
    reps: 5,
    createdAt: '2026-12-03T12:05:00Z',
    updatedAt: '2026-12-03T12:05:00Z',
  },
  {
    id: 'set-9',
    person: 'Alex',
    date: '2026-11-28',
    sessionName: 'Back Attack',
    exercise: 'Deadlift',
    kg: 110,
    reps: 6,
    createdAt: '2026-11-28T16:00:00Z',
    updatedAt: '2026-11-28T16:00:00Z',
  },
  {
    id: 'set-10',
    person: 'Alex',
    date: '2026-11-28',
    sessionName: 'Back Attack',
    exercise: 'Deadlift',
    kg: 110,
    reps: 6,
    createdAt: '2026-11-28T16:05:00Z',
    updatedAt: '2026-11-28T16:05:00Z',
  },
  {
    id: 'set-11',
    person: 'Alex',
    date: '2026-11-28',
    sessionName: 'Back Attack',
    exercise: 'Deadlift',
    kg: 110,
    reps: 5,
    createdAt: '2026-11-28T16:10:00Z',
    updatedAt: '2026-11-28T16:10:00Z',
  },
  {
    id: 'set-12',
    person: 'Alex',
    date: '2026-11-30',
    sessionName: 'Chest Day',
    exercise: 'Bench Press',
    kg: 75,
    reps: 10,
    createdAt: '2026-11-30T10:00:00Z',
    updatedAt: '2026-11-30T10:00:00Z',
  },
  {
    id: 'set-13',
    person: 'Alex',
    date: '2026-11-30',
    sessionName: 'Chest Day',
    exercise: 'Bench Press',
    kg: 75,
    reps: 10,
    createdAt: '2026-11-30T10:05:00Z',
    updatedAt: '2026-11-30T10:05:00Z',
  },
  {
    id: 'set-14',
    person: 'Alex',
    date: '2026-11-30',
    sessionName: 'Chest Day',
    exercise: 'Bench Press',
    kg: 75,
    reps: 9,
    createdAt: '2026-11-30T10:10:00Z',
    updatedAt: '2026-11-30T10:10:00Z',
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
  private setsKey = 'swol-sets';
  private challengesKey = 'swol-challenges';

  constructor() {
    this.initializeStorage();
  }

  private initializeStorage() {
    if (!localStorage.getItem(this.setsKey)) {
      localStorage.setItem(this.setsKey, JSON.stringify(SAMPLE_SETS));
    }
    if (!localStorage.getItem(this.challengesKey)) {
      localStorage.setItem(this.challengesKey, JSON.stringify(SAMPLE_CHALLENGES));
    }
  }

  async getAllSets(): Promise<WorkoutSet[]> {
    const data = localStorage.getItem(this.setsKey);
    return data ? JSON.parse(data) : [];
  }

  async addSet(set: Omit<WorkoutSet, 'id' | 'createdAt' | 'updatedAt'>): Promise<WorkoutSet> {
    const sets = await this.getAllSets();
    const now = new Date().toISOString();
    const newSet: WorkoutSet = {
      ...set,
      id: `set-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      createdAt: now,
      updatedAt: now,
    };
    sets.push(newSet);
    localStorage.setItem(this.setsKey, JSON.stringify(sets));
    return newSet;
  }

  async updateSet(id: string, updates: Partial<WorkoutSet>): Promise<WorkoutSet> {
    const sets = await this.getAllSets();
    const index = sets.findIndex(s => s.id === id);
    if (index === -1) throw new Error('Set not found');
    
    sets[index] = {
      ...sets[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(this.setsKey, JSON.stringify(sets));
    return sets[index];
  }

  async deleteSet(id: string): Promise<void> {
    const sets = await this.getAllSets();
    const filtered = sets.filter(s => s.id !== id);
    localStorage.setItem(this.setsKey, JSON.stringify(filtered));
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

  async getPendingChanges(): Promise<number> {
    return 0; // Local storage is always in sync
  }

  async sync(): Promise<void> {
    // No-op for local storage
  }
}
