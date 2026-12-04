import type { WorkoutSet, Challenge } from '../types';

export interface StorageAdapter {
  // Sets
  getAllSets(): Promise<WorkoutSet[]>;
  addSet(set: Omit<WorkoutSet, 'id' | 'createdAt' | 'updatedAt'>): Promise<WorkoutSet>;
  updateSet(id: string, updates: Partial<WorkoutSet>): Promise<WorkoutSet>;
  deleteSet(id: string): Promise<void>;
  
  // Challenges
  getAllChallenges(): Promise<Challenge[]>;
  addChallenge(challenge: Omit<Challenge, 'id' | 'createdAt'>): Promise<Challenge>;
  updateChallenge(id: string, updates: Partial<Challenge>): Promise<Challenge>;
  deleteChallenge(id: string): Promise<void>;
  
  // Sync status
  getPendingChanges(): Promise<number>;
  sync(): Promise<void>;
}
