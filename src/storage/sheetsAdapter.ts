import type { StorageAdapter } from './interface';
import type { WorkoutSet, Challenge } from '../types';

interface PendingChange {
  id: string;
  type: 'addSet' | 'updateSet' | 'deleteSet' | 'addChallenge' | 'updateChallenge' | 'deleteChallenge';
  data: any;
  timestamp: string;
}

export class GoogleSheetsAdapter implements StorageAdapter {
  private apiEndpoint: string;
  private cache: { sets: WorkoutSet[]; challenges: Challenge[]; lastFetch: number } | null = null;
  private pendingChanges: PendingChange[] = [];
  private readonly CACHE_DURATION = 30000; // 30 seconds
  private readonly PENDING_KEY = 'swol-pending-changes';
  private syncInProgress: Promise<void> | null = null;
  private syncAgain = false;

  constructor(apiEndpoint: string) {
    this.apiEndpoint = apiEndpoint;
    this.loadPendingChanges();
  }

  private loadPendingChanges() {
    const stored = localStorage.getItem(this.PENDING_KEY);
    if (stored) {
      this.pendingChanges = JSON.parse(stored);
    }
  }

  private savePendingChanges() {
    localStorage.setItem(this.PENDING_KEY, JSON.stringify(this.pendingChanges));
  }

  private addPendingChange(change: Omit<PendingChange, 'id' | 'timestamp'>) {
    this.pendingChanges.push({
      ...change,
      id: `pending-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
    });
    this.savePendingChanges();
  }

  private async fetchFromSheet(): Promise<{ sets: WorkoutSet[]; challenges: Challenge[] }> {
    const response = await fetch(`${this.apiEndpoint}?action=getAll`);
    if (!response.ok) {
      throw new Error(`Failed to fetch from sheet: ${response.statusText}`);
    }
    const data = await response.json();
    
    // Deduplicate by id (defensive - in case sheet has duplicates)
    const setsMap = new Map<string, WorkoutSet>();
    for (const set of data.sets || []) {
      setsMap.set(set.id, set);
    }
    
    const challengesMap = new Map<string, Challenge>();
    for (const challenge of data.challenges || []) {
      challengesMap.set(challenge.id, challenge);
    }
    
    return {
      sets: Array.from(setsMap.values()),
      challenges: Array.from(challengesMap.values()),
    };
  }

  private async getCachedData(): Promise<{ sets: WorkoutSet[]; challenges: Challenge[] }> {
    const now = Date.now();
    if (this.cache && (now - this.cache.lastFetch) < this.CACHE_DURATION) {
      return { sets: this.cache.sets, challenges: this.cache.challenges };
    }

    try {
      const data = await this.fetchFromSheet();
      this.cache = { ...data, lastFetch: now };
      return data;
    } catch (error) {
      if (this.cache) {
        // Return stale cache if fetch fails
        console.warn('Using stale cache due to fetch error:', error);
        return { sets: this.cache.sets, challenges: this.cache.challenges };
      }
      throw error;
    }
  }

  async getAllSets(): Promise<WorkoutSet[]> {
    const { sets } = await this.getCachedData();
    return sets;
  }

  async addSet(set: Omit<WorkoutSet, 'id' | 'createdAt' | 'updatedAt'>): Promise<WorkoutSet> {
    const now = new Date().toISOString();
    const newSet: WorkoutSet = {
      ...set,
      id: `set-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      createdAt: now,
      updatedAt: now,
    };

    // Optimistically add to cache
    if (this.cache) {
      this.cache.sets.push(newSet);
    }

    // Queue for sync
    this.addPendingChange({ type: 'addSet', data: newSet });

    // Try to sync immediately in background
    this.sync().catch(err => console.error('Background sync failed:', err));

    return newSet;
  }

  async updateSet(id: string, updates: Partial<WorkoutSet>): Promise<WorkoutSet> {
    const sets = await this.getAllSets();
    const existing = sets.find(s => s.id === id);
    if (!existing) throw new Error('Set not found');

    const updatedSet: WorkoutSet = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    // Optimistically update cache
    if (this.cache) {
      const index = this.cache.sets.findIndex(s => s.id === id);
      if (index !== -1) {
        this.cache.sets[index] = updatedSet;
      }
    }

    this.addPendingChange({ type: 'updateSet', data: updatedSet });
    this.sync().catch(err => console.error('Background sync failed:', err));

    return updatedSet;
  }

  async deleteSet(id: string): Promise<void> {
    // Optimistically remove from cache
    if (this.cache) {
      this.cache.sets = this.cache.sets.filter(s => s.id !== id);
    }

    this.addPendingChange({ type: 'deleteSet', data: { id } });
    this.sync().catch(err => console.error('Background sync failed:', err));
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

    this.addPendingChange({ type: 'addChallenge', data: newChallenge });
    this.sync().catch(err => console.error('Background sync failed:', err));

    return newChallenge;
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

    this.addPendingChange({ type: 'updateChallenge', data: updatedChallenge });
    this.sync().catch(err => console.error('Background sync failed:', err));

    return updatedChallenge;
  }

  async deleteChallenge(id: string): Promise<void> {
    if (this.cache) {
      this.cache.challenges = this.cache.challenges.filter(c => c.id !== id);
    }

    this.addPendingChange({ type: 'deleteChallenge', data: { id } });
    this.sync().catch(err => console.error('Background sync failed:', err));
  }

  async getPendingChanges(): Promise<number> {
    return this.pendingChanges.length;
  }

  async sync(): Promise<void> {
    // If sync is already in progress, mark that we need to sync again and wait
    if (this.syncInProgress) {
      this.syncAgain = true;
      await this.syncInProgress;
      return;
    }

    if (this.pendingChanges.length === 0) return;

    // Start sync and store the promise
    this.syncInProgress = this.doSync();
    
    try {
      await this.syncInProgress;
    } finally {
      this.syncInProgress = null;
      
      // If new changes arrived during sync, sync again
      if (this.syncAgain && this.pendingChanges.length > 0) {
        this.syncAgain = false;
        return this.sync();
      }
    }
  }

  private async doSync(): Promise<void> {
    if (this.pendingChanges.length === 0) return;

    // Snapshot the batch being sent
    const changesToSend = [...this.pendingChanges];
    const changeIds = new Set(changesToSend.map(c => c.id));

    try {
      // Use text/plain to avoid CORS preflight - Google Apps Script doesn't handle OPTIONS
      const response = await fetch(this.apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ changes: changesToSend }),
      });

      if (!response.ok) {
        throw new Error(`Sync failed: ${response.statusText}`);
      }

      // Only remove the changes that were successfully sent
      this.pendingChanges = this.pendingChanges.filter(c => !changeIds.has(c.id));
      this.savePendingChanges();

      // Invalidate cache to force refresh
      this.cache = null;
    } catch (error) {
      console.error('Sync error:', error);
      throw error;
    }
  }
}
