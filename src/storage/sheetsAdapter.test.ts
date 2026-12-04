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
  });
});
