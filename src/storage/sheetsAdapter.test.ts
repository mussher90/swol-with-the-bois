import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { GoogleSheetsAdapter } from './sheetsAdapter';

describe('GoogleSheetsAdapter', () => {
  let adapter: GoogleSheetsAdapter;
  const mockEndpoint = 'https://script.google.com/macros/s/test/exec';

  beforeEach(() => {
    adapter = new GoogleSheetsAdapter(mockEndpoint);
    vi.clearAllMocks();
    global.fetch = vi.fn();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('saveWorkout', () => {
    it('should use text/plain content-type to avoid CORS preflight', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });
      global.fetch = mockFetch;

      await adapter.saveWorkout({
        person: 'Test',
        date: '2026-12-04',
        workout: [
          {
            name: 'Bench Press',
            sets: [{ kg: 80, reps: 10 }],
          },
        ],
      });

      expect(mockFetch).toHaveBeenCalledWith(
        mockEndpoint,
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        })
      );

      const callArgs = mockFetch.mock.calls[0];
      const body = callArgs[1].body;
      expect(() => JSON.parse(body)).not.toThrow();
      
      const parsedBody = JSON.parse(body);
      expect(parsedBody).toHaveProperty('action', 'saveWorkout');
      expect(parsedBody).toHaveProperty('workout');
      expect(parsedBody.workout).toHaveProperty('key', 'Test|2026-12-04');
    });

    it('should not use application/json content-type', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });
      global.fetch = mockFetch;

      await adapter.saveWorkout({
        person: 'Test',
        date: '2026-12-04',
        workout: [
          {
            name: 'Squat',
            sets: [{ kg: 100, reps: 5 }],
          },
        ],
      });

      const callArgs = mockFetch.mock.calls[0];
      const headers = callArgs[1].headers;
      
      expect(headers['Content-Type']).not.toBe('application/json');
      expect(headers['Content-Type']).toBe('text/plain;charset=utf-8');
    });

    it('should construct correct key from person and date', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });
      global.fetch = mockFetch;

      await adapter.saveWorkout({
        person: 'Alex',
        date: '2026-12-05',
        workout: [
          {
            name: 'Deadlift',
            sets: [{ kg: 120, reps: 3 }],
          },
        ],
      });

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      
      expect(body.workout.key).toBe('Alex|2026-12-05');
      expect(body.workout.person).toBe('Alex');
      expect(body.workout.date).toBe('2026-12-05');
    });

    it('should include updatedAt timestamp', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });
      global.fetch = mockFetch;

      await adapter.saveWorkout({
        person: 'Test',
        date: '2026-12-04',
        workout: [
          {
            name: 'Press',
            sets: [{ kg: 60, reps: 8 }],
          },
        ],
      });
      
      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      
      expect(body.workout.updatedAt).toBeDefined();
      expect(typeof body.workout.updatedAt).toBe('string');
      expect(() => new Date(body.workout.updatedAt)).not.toThrow();
    });

    it('should handle server errors', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        statusText: 'Internal Server Error',
      });
      global.fetch = mockFetch;

      await expect(adapter.saveWorkout({
        person: 'Test',
        date: '2026-12-04',
        workout: [],
      })).rejects.toThrow('Failed to save workout');
    });
  });

  describe('deleteWorkout', () => {
    it('should use text/plain content-type for delete', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });
      global.fetch = mockFetch;

      await adapter.deleteWorkout('Test', '2026-12-04');

      expect(mockFetch).toHaveBeenCalledWith(
        mockEndpoint,
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        })
      );

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      
      expect(body).toHaveProperty('action', 'deleteWorkout');
      expect(body).toHaveProperty('key', 'Test|2026-12-04');
    });
  });

  describe('fetchFromSheet', () => {
    it('should use GET request for fetching all data', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ workouts: [], challenges: [] }),
      });
      global.fetch = mockFetch;

      await adapter.getAllWorkouts();

      expect(mockFetch).toHaveBeenCalledWith(`${mockEndpoint}?action=getAll`);
      
      const callArgs = mockFetch.mock.calls[0];
      expect(callArgs.length).toBe(1);
    });

    it('should deduplicate workouts by key when fetching', async () => {
      const duplicateWorkouts = [
        { 
          key: 'Alex|2026-12-04',
          person: 'Alex',
          date: '2026-12-04',
          workout: [{ name: 'Bench', sets: [{ kg: 80, reps: 10 }] }],
          updatedAt: '2026-12-04T10:00:00Z'
        },
        { 
          key: 'Alex|2026-12-04',
          person: 'Alex',
          date: '2026-12-04',
          workout: [{ name: 'Bench', sets: [{ kg: 80, reps: 10 }] }],
          updatedAt: '2026-12-04T10:00:00Z'
        },
        { 
          key: 'Jordan|2026-12-05',
          person: 'Jordan',
          date: '2026-12-05',
          workout: [{ name: 'Squat', sets: [{ kg: 100, reps: 5 }] }],
          updatedAt: '2026-12-05T10:00:00Z'
        },
      ];

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ workouts: duplicateWorkouts, challenges: [] }),
      });
      global.fetch = mockFetch;

      const workouts = await adapter.getAllWorkouts();

      expect(workouts).toHaveLength(2);
      expect(workouts.find(w => w.key === 'Alex|2026-12-04')).toBeDefined();
      expect(workouts.find(w => w.key === 'Jordan|2026-12-05')).toBeDefined();
    });
  });

  describe('cache behavior', () => {
    it('should cache fetched data for 30 seconds', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ workouts: [], challenges: [] }),
      });
      global.fetch = mockFetch;

      await adapter.getAllWorkouts();
      await adapter.getAllWorkouts();
      await adapter.getAllWorkouts();

      const fetchCalls = mockFetch.mock.calls.filter(call => call[0].includes('action=getAll'));
      expect(fetchCalls).toHaveLength(1);
    });

    it('should optimistically update cache on save', async () => {
      const mockFetch = vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ workouts: [], challenges: [] }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true }),
        });
      
      global.fetch = mockFetch;

      await adapter.getAllWorkouts();
      
      await adapter.saveWorkout({
        person: 'Test',
        date: '2026-12-04',
        workout: [{ name: 'Bench', sets: [{ kg: 80, reps: 10 }] }],
      });

      const workouts = await adapter.getAllWorkouts();
      
      expect(workouts).toHaveLength(1);
      expect(workouts[0].key).toBe('Test|2026-12-04');
    });

    it('should rollback cache on save failure', async () => {
      const mockFetch = vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ workouts: [], challenges: [] }),
        })
        .mockResolvedValueOnce({
          ok: false,
          statusText: 'Server Error',
        });
      
      global.fetch = mockFetch;

      await adapter.getAllWorkouts();
      
      await expect(adapter.saveWorkout({
        person: 'Test',
        date: '2026-12-04',
        workout: [],
      })).rejects.toThrow();

      const workouts = await adapter.getAllWorkouts();
      expect(workouts).toHaveLength(0);
    });
  });

  describe('challenges', () => {
    it('should use text/plain for challenge operations', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });
      global.fetch = mockFetch;

      await adapter.addChallenge({
        name: 'Test Challenge',
        metric: 'totalVolume',
        startDate: '2026-12-01',
        endDate: '2026-12-31',
        participants: ['Alex', 'Jordan'],
      });

      const callArgs = mockFetch.mock.calls[0];
      expect(callArgs[1].headers['Content-Type']).toBe('text/plain;charset=utf-8');
      
      const body = JSON.parse(callArgs[1].body);
      expect(body.action).toBe('addChallenge');
    });
  });
});
