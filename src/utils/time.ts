/**
 * Time and date utilities for GROVE commitment scheduling.
 */

/**
 * Add a number of days to a date.
 * @param date - Base date
 * @param days - Days to add
 */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

/**
 * Compute the end date of a commitment given a start date and duration.
 * @param startDate - ISO string for start date
 * @param durationDays - Commitment duration in days
 */
export function computeEndDate(startDate: string, durationDays: number): string {
  const start = new Date(startDate);
  const end = addDays(start, durationDays);
  return end.toISOString();
}

/**
 * Compute the check-in deadline timestamp for a given date and UTC hour.
 * @param scheduledDate - ISO date string for the check-in date
 * @param deadlineHour - UTC hour (0–23) when the deadline falls
 */
export function computeDeadline(scheduledDate: string, deadlineHour: number): string {
  const date = new Date(scheduledDate);
  date.setUTCHours(deadlineHour, 0, 0, 0);
  return date.toISOString();
}

/**
 * Returns the number of milliseconds until a given ISO timestamp.
 * Returns 0 if the timestamp is in the past.
 * @param isoTimestamp - ISO string deadline
 */
export function msUntil(isoTimestamp: string): number {
  const deadline = new Date(isoTimestamp).getTime();
  const now = Date.now();
  return Math.max(0, deadline - now);
}

/**
 * Returns true if a given ISO timestamp is within the specified number of hours.
 * @param isoTimestamp - ISO string deadline
 * @param hours - Threshold in hours
 */
export function isWithinHours(isoTimestamp: string, hours: number): boolean {
  return msUntil(isoTimestamp) <= hours * 60 * 60 * 1000;
}

/**
 * Returns a human-readable countdown string: "2h 34m" or "45s".
 * @param isoTimestamp - ISO string deadline
 */
export function formatCountdown(isoTimestamp: string): string {
  const ms = msUntil(isoTimestamp);
  if (ms === 0) return 'Expired';
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

/**
 * Returns a short relative time string: "2h ago", "just now", "in 3d".
 * @param isoTimestamp - ISO string timestamp
 */
export function formatRelativeTime(isoTimestamp: string): string {
  const diff = Date.now() - new Date(isoTimestamp).getTime();
  const absDiff = Math.abs(diff);
  const seconds = Math.floor(absDiff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  const past = diff > 0;
  if (seconds < 10) return 'just now';
  if (minutes < 1) return past ? `${seconds}s ago` : `in ${seconds}s`;
  if (hours < 1) return past ? `${minutes}m ago` : `in ${minutes}m`;
  if (days < 1) return past ? `${hours}h ago` : `in ${hours}h`;
  return past ? `${days}d ago` : `in ${days}d`;
}

/**
 * Check if today is a valid check-in day given the commitment start date and frequency.
 * @param startDate - ISO string start date
 * @param frequency - 'DAILY' | 'THREE_PER_WEEK' | 'WEEKLY'
 */
export function isTodayCheckInDay(
  startDate: string,
  frequency: 'DAILY' | 'THREE_PER_WEEK' | 'WEEKLY',
): boolean {
  const start = new Date(startDate);
  const now = new Date();
  const daysSinceStart = Math.floor(
    (now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (frequency === 'DAILY') return true;
  if (frequency === 'WEEKLY') return daysSinceStart % 7 === 0;
  if (frequency === 'THREE_PER_WEEK') {
    // Check-in on Mon/Wed/Fri relative to start day
    const dayOfWeek = (start.getUTCDay() + daysSinceStart) % 7;
    return dayOfWeek === 1 || dayOfWeek === 3 || dayOfWeek === 5;
  }
  return false;
}
