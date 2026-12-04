import type { Workout, Challenge } from '../types';

export interface StorageAdapter {
  getAllWorkouts(): Promise<Workout[]>;
  saveWorkout(workout: Omit<Workout, 'key' | 'updatedAt'>): Promise<Workout>;
  deleteWorkout(person: string, date: string): Promise<void>;
  
  getAllChallenges(): Promise<Challenge[]>;
  addChallenge(challenge: Omit<Challenge, 'id' | 'createdAt'>): Promise<Challenge>;
  updateChallenge(id: string, updates: Partial<Challenge>): Promise<Challenge>;
  deleteChallenge(id: string): Promise<void>;
}
