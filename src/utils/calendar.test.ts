import { describe, it, expect } from 'vitest';
import {
  getMonthCalendar,
  formatDateStr,
  isSameDay,
  getMonthName,
} from './calendar';

describe('getMonthCalendar', () => {
  it('should generate correct number of days', () => {
    const days = getMonthCalendar(2026, 11); // December 2026
    expect(days).toHaveLength(42); // Always 6 rows of 7 days
  });

  it('should start with Monday', () => {
    const days = getMonthCalendar(2026, 11); // December 2026
    // December 1, 2026 is a Tuesday, so the first day should be from previous month (Monday)
    expect(days[0].isCurrentMonth).toBe(false);
  });

  it('should mark current month days correctly', () => {
    const days = getMonthCalendar(2026, 11); // December 2026
    const currentMonthDays = days.filter(d => d.isCurrentMonth);
    expect(currentMonthDays).toHaveLength(31); // December has 31 days
  });

  it('should format dates correctly', () => {
    const days = getMonthCalendar(2026, 11); // December 2026
    const firstCurrentMonthDay = days.find(d => d.isCurrentMonth && d.date.getDate() === 1);
    expect(firstCurrentMonthDay?.dateStr).toBe('2026-12-01');
  });
});

describe('formatDateStr', () => {
  it('should format dates as YYYY-MM-DD', () => {
    const date = new Date(2026, 11, 4); // December 4, 2026
    expect(formatDateStr(date)).toBe('2026-12-04');
  });

  it('should pad single-digit months and days', () => {
    const date = new Date(2026, 0, 5); // January 5, 2026
    expect(formatDateStr(date)).toBe('2026-01-05');
  });
});

describe('isSameDay', () => {
  it('should return true for same day', () => {
    const date1 = new Date(2026, 11, 4, 10, 30);
    const date2 = new Date(2026, 11, 4, 15, 45);
    expect(isSameDay(date1, date2)).toBe(true);
  });

  it('should return false for different days', () => {
    const date1 = new Date(2026, 11, 4);
    const date2 = new Date(2026, 11, 5);
    expect(isSameDay(date1, date2)).toBe(false);
  });

  it('should return false for different months', () => {
    const date1 = new Date(2026, 10, 4);
    const date2 = new Date(2026, 11, 4);
    expect(isSameDay(date1, date2)).toBe(false);
  });
});

describe('getMonthName', () => {
  it('should return correct month names', () => {
    expect(getMonthName(0)).toBe('January');
    expect(getMonthName(5)).toBe('June');
    expect(getMonthName(11)).toBe('December');
  });
});
