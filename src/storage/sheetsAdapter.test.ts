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

  describe('sync', () => {
    it('should use text/plain content-type to avoid CORS preflight', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });
      global.fetch = mockFetch;

      // Add a pending change
      await adapter.addSet({
        person: 'Test',
        date: '2026-12-04',
        sessionName: 'Test Session',
        exercise: 'Bench Press',
        kg: 80,
        reps: 10,
      });

      // Wait for background sync to complete
      await new Promise(resolve => setTimeout(resolve, 100));

      // Verify fetch was called with correct headers
      expect(mockFetch).toHaveBeenCalledWith(
        mockEndpoint,
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        })
      );

      // Verify body is still JSON
      const callArgs = mockFetch.mock.calls[0];
      const body = callArgs[1].body;
      expect(() => JSON.parse(body)).not.toThrow();
      
      const parsedBody = JSON.parse(body);
      expect(parsedBody).toHaveProperty('changes');
      expect(Array.isArray(parsedBody.changes)).toBe(true);
    });

    it('should not use application/json content-type', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });
      global.fetch = mockFetch;

      await adapter.addSet({
        person: 'Test',
        date: '2026-12-04',
        sessionName: 'Test Session',
        exercise: 'Squat',
        kg: 100,
        reps: 5,
      });

      await new Promise(resolve => setTimeout(resolve, 100));

      const callArgs = mockFetch.mock.calls[0];
      const headers = callArgs[1].headers;
      
      // Should NOT be application/json (which triggers preflight)
      expect(headers['Content-Type']).not.toBe('application/json');
      // Should be text/plain
      expect(headers['Content-Type']).toBe('text/plain;charset=utf-8');
    });

    it('should preserve pending changes when sync fails', async () => {
      const mockFetch = vi.fn().mockRejectedValue(new Error('Network error'));
      global.fetch = mockFetch;

      await adapter.addSet({
        person: 'Test',
        date: '2026-12-04',
        sessionName: 'Test Session',
        exercise: 'Deadlift',
        kg: 120,
        reps: 3,
      });

      await new Promise(resolve => setTimeout(resolve, 100));

      // Pending changes should still be queued
      const pendingCount = await adapter.getPendingChanges();
      expect(pendingCount).toBeGreaterThan(0);
    });

    it('should clear pending changes after successful sync', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });
      global.fetch = mockFetch;

      await adapter.addSet({
        person: 'Test',
        date: '2026-12-04',
        sessionName: 'Test Session',
        exercise: 'Press',
        kg: 60,
        reps: 8,
      });

      await new Promise(resolve => setTimeout(resolve, 100));

      const pendingCount = await adapter.getPendingChanges();
      expect(pendingCount).toBe(0);
    });
  });

  describe('fetchFromSheet', () => {
    it('should use GET request without special headers', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ sets: [], challenges: [] }),
      });
      global.fetch = mockFetch;

      await adapter.getAllSets();

      expect(mockFetch).toHaveBeenCalledWith(`${mockEndpoint}?action=getAll`);
      
      // GET requests don't need special headers
      const callArgs = mockFetch.mock.calls[0];
      expect(callArgs.length).toBe(1); // Only URL, no options
    });

    it('should deduplicate sets by id when fetching', async () => {
      const duplicateSets = [
        { id: 'set-1', person: 'Alex', date: '2026-12-04', sessionName: 'Test', exercise: 'Bench', kg: 80, reps: 10, createdAt: '2026-12-04T10:00:00Z', updatedAt: '2026-12-04T10:00:00Z' },
        { id: 'set-1', person: 'Alex', date: '2026-12-04', sessionName: 'Test', exercise: 'Bench', kg: 80, reps: 10, createdAt: '2026-12-04T10:00:00Z', updatedAt: '2026-12-04T10:00:00Z' },
        { id: 'set-2', person: 'Alex', date: '2026-12-04', sessionName: 'Test', exercise: 'Squat', kg: 100, reps: 5, createdAt: '2026-12-04T10:05:00Z', updatedAt: '2026-12-04T10:05:00Z' },
      ];

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ sets: duplicateSets, challenges: [] }),
      });
      global.fetch = mockFetch;

      const sets = await adapter.getAllSets();

      // Should only have 2 unique sets
      expect(sets).toHaveLength(2);
      expect(sets.find(s => s.id === 'set-1')).toBeDefined();
      expect(sets.find(s => s.id === 'set-2')).toBeDefined();
    });
  });

  describe('concurrent sync handling', () => {
    it('should not send same changes twice during concurrent syncs', async () => {
      const mockFetch = vi.fn().mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve({ ok: true }), 100))
      );
      global.fetch = mockFetch;

      // Add first set
      await adapter.addSet({
        person: 'Test',
        date: '2026-12-04',
        sessionName: 'Test',
        exercise: 'Bench',
        kg: 80,
        reps: 10,
      });

      // Add second set while first sync is in progress
      await new Promise(resolve => setTimeout(resolve, 50));
      await adapter.addSet({
        person: 'Test',
        date: '2026-12-04',
        sessionName: 'Test',
        exercise: 'Squat',
        kg: 100,
        reps: 5,
      });

      // Wait for all syncs to complete
      await new Promise(resolve => setTimeout(resolve, 300));

      // Should have made 2 POST calls (one for first set, one re-run for second)
      const postCalls = mockFetch.mock.calls.filter(call => call[1]?.method === 'POST');
      expect(postCalls.length).toBeGreaterThanOrEqual(1);
      expect(postCalls.length).toBeLessThanOrEqual(2);

      // Verify each change was sent exactly once across all calls
      const allSentChanges = postCalls.flatMap(call => {
        const body = JSON.parse(call[1].body);
        return body.changes;
      });

      const changeIds = allSentChanges.map((c: any) => c.id);
      const uniqueIds = new Set(changeIds);
      
      // Each change should be sent exactly once
      expect(changeIds.length).toBe(uniqueIds.size);
    });

    it('should handle rapid successive adds without duplicating', async () => {
      let callCount = 0;
      const mockFetch = vi.fn().mockImplementation(() => {
        callCount++;
        return Promise.resolve({ ok: true });
      });
      global.fetch = mockFetch;

      // Add 3 sets rapidly
      await Promise.all([
        adapter.addSet({ person: 'Test', date: '2026-12-04', sessionName: 'Test', exercise: 'Ex1', kg: 80, reps: 10 }),
        adapter.addSet({ person: 'Test', date: '2026-12-04', sessionName: 'Test', exercise: 'Ex2', kg: 90, reps: 8 }),
        adapter.addSet({ person: 'Test', date: '2026-12-04', sessionName: 'Test', exercise: 'Ex3', kg: 100, reps: 6 }),
      ]);

      await new Promise(resolve => setTimeout(resolve, 200));

      // Count total changes sent
      const postCalls = mockFetch.mock.calls.filter(call => call[1]?.method === 'POST');
      const allChanges = postCalls.flatMap(call => {
        const body = JSON.parse(call[1].body);
        return body.changes;
      });

      // Should have sent exactly 3 changes total
      expect(allChanges.length).toBe(3);
      
      // All should have unique IDs
      const ids = allChanges.map((c: any) => c.id);
      expect(new Set(ids).size).toBe(3);
    });

    it('should retry sync if new changes arrive during sync', async () => {
      let syncCount = 0;
      const mockFetch = vi.fn().mockImplementation(() => {
        syncCount++;
        return new Promise(resolve => 
          setTimeout(() => resolve({ ok: true }), 100)
        );
      });
      global.fetch = mockFetch;

      // Start first sync
      await adapter.addSet({
        person: 'Test',
        date: '2026-12-04',
        sessionName: 'Test',
        exercise: 'Bench',
        kg: 80,
        reps: 10,
      });

      // Add another change while sync is in flight
      await new Promise(resolve => setTimeout(resolve, 50));
      await adapter.addSet({
        person: 'Test',
        date: '2026-12-04',
        sessionName: 'Test',
        exercise: 'Squat',
        kg: 100,
        reps: 5,
      });

      // Wait for all syncs
      await new Promise(resolve => setTimeout(resolve, 400));

      // Should have made multiple sync attempts
      const postCalls = mockFetch.mock.calls.filter(call => call[1]?.method === 'POST');
      expect(postCalls.length).toBeGreaterThan(1);

      // All pending changes should be cleared
      const pending = await adapter.getPendingChanges();
      expect(pending).toBe(0);
    });
  });
});
