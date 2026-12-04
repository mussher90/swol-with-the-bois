import type { StorageAdapter } from './interface';
import type { Workout, Challenge } from '../types';

export class GoogleSheetsAdapter implements StorageAdapter {
  private apiEndpoint: string;
  private cache: { workouts: Workout[]; challenges: Challenge[]; lastFetch: number } | null = null;
  private readonly CACHE_DURATION = 30000; // 30 seconds

  constructor(apiEndpoint: string) {
    this.apiEndpoint = apiEndpoint;
  }

  private async fetchFromSheet(): Promise<{ workouts: Workout[]; challenges: Challenge[] }> {
    const response = await fetch(`${this.apiEndpoint}?action=getAll`);
    if (!response.ok) {
      throw new Error(`Failed to fetch from sheet: ${response.statusText}`);
    }
    const data = await response.json();
    
    const workoutsMap = new Map<string, Workout>();
    for (const workout of data.workouts || []) {
      workoutsMap.set(workout.key, workout);
    }
    
    const challengesMap = new Map<string, Challenge>();
    for (const challenge of data.challenges || []) {
      challengesMap.set(challenge.id, challenge);
    }
    
    return {
      workouts: Array.from(workoutsMap.values()),
      challenges: Array.from(challengesMap.values()),
    };
  }

  private async getCachedData(): Promise<{ workouts: Workout[]; challenges: Challenge[] }> {
    const now = Date.now();
    if (this.cache && (now - this.cache.lastFetch) < this.CACHE_DURATION) {
      return { workouts: this.cache.workouts, challenges: this.cache.challenges };
    }

    try {
      const data = await this.fetchFromSheet();
      this.cache = { ...data, lastFetch: now };
      return data;
    } catch (error) {
      if (this.cache) {
        console.warn('Using stale cache due to fetch error:', error);
        return { workouts: this.cache.workouts, challenges: this.cache.challenges };
      }
      throw error;
    }
  }

  async getAllWorkouts(): Promise<Workout[]> {
    const { workouts } = await this.getCachedData();
    return workouts;
  }

  async saveWorkout(workout: Omit<Workout, 'key' | 'updatedAt'>): Promise<Workout> {
    const key = `${workout.person}|${workout.date}`;
    const now = new Date().toISOString();
    
    const newWorkout: Workout = {
      ...workout,
      key,
      updatedAt: now,
    };

    if (this.cache) {
      const index = this.cache.workouts.findIndex(w => w.key === key);
      if (index !== -1) {
        this.cache.workouts[index] = newWorkout;
      } else {
        this.cache.workouts.push(newWorkout);
      }
    }

    try {
      const response = await fetch(this.apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'saveWorkout', workout: newWorkout }),
      });

      if (!response.ok) {
        throw new Error(`Failed to save workout: ${response.statusText}`);
      }

      return newWorkout;
    } catch (error) {
      if (this.cache) {
        const index = this.cache.workouts.findIndex(w => w.key === key);
        if (index !== -1) {
          this.cache.workouts.splice(index, 1);
        }
      }
      throw error;
    }
  }

  async deleteWorkout(person: string, date: string): Promise<void> {
    const key = `${person}|${date}`;

    if (this.cache) {
      this.cache.workouts = this.cache.workouts.filter(w => w.key !== key);
    }

    try {
      const response = await fetch(this.apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'deleteWorkout', key }),
      });

      if (!response.ok) {
        throw new Error(`Failed to delete workout: ${response.statusText}`);
      }
    } catch (error) {
      this.cache = null;
      throw error;
    }
  }

  async getAllChallenges(): Promise<Challenge[]> {
    const { challenges } = await this.getCachedData();
    return challenges;
  }

  async addChallenge(challenge: Omit<Challenge, 'id' | 'createdAt'>): Promise<Challenge> {
    const newChallenge: Challenge = {
      ...challenge,
      id: `challenge-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
    };

    if (this.cache) {
      this.cache.challenges.push(newChallenge);
    }

    try {
      const response = await fetch(this.apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'addChallenge', challenge: newChallenge }),
      });

      if (!response.ok) {
        throw new Error(`Failed to add challenge: ${response.statusText}`);
      }

      return newChallenge;
    } catch (error) {
      if (this.cache) {
        this.cache.challenges = this.cache.challenges.filter(c => c.id !== newChallenge.id);
      }
      throw error;
    }
  }

  async updateChallenge(id: string, updates: Partial<Challenge>): Promise<Challenge> {
    const challenges = await this.getAllChallenges();
    const existing = challenges.find(c => c.id === id);
    if (!existing) throw new Error('Challenge not found');

    const updatedChallenge: Challenge = { ...existing, ...updates };

    if (this.cache) {
      const index = this.cache.challenges.findIndex(c => c.id === id);
      if (index !== -1) {
        this.cache.challenges[index] = updatedChallenge;
      }
    }

    try {
      const response = await fetch(this.apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'updateChallenge', challenge: updatedChallenge }),
      });

      if (!response.ok) {
        throw new Error(`Failed to update challenge: ${response.statusText}`);
      }

      return updatedChallenge;
    } catch (error) {
      this.cache = null;
      throw error;
    }
  }

  async deleteChallenge(id: string): Promise<void> {
    if (this.cache) {
      this.cache.challenges = this.cache.challenges.filter(c => c.id !== id);
    }

    try {
      const response = await fetch(this.apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'deleteChallenge', id }),
      });

      if (!response.ok) {
        throw new Error(`Failed to delete challenge: ${response.statusText}`);
      }
    } catch (error) {
      this.cache = null;
      throw error;
    }
  }
}
