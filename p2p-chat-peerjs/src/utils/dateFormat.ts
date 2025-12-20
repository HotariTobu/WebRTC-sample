import { format, formatDistanceToNow } from 'date-fns';

/**
 * Format a date to a readable time string (HH:mm).
 */
export function formatTime(date: Date | number): string {
  return format(date, 'HH:mm');
}

/**
 * Format a date to a full timestamp (HH:mm:ss).
 */
export function formatTimestamp(date: Date | number): string {
  return format(date, 'HH:mm:ss');
}

/**
 * Format a date to a relative time string (e.g., "5 minutes ago").
 */
export function formatRelativeTime(date: Date | number): string {
  return formatDistanceToNow(date, { addSuffix: true });
}

/**
 * Format a date to a full date and time string.
 */
export function formatDateTime(date: Date | number): string {
  return format(date, 'yyyy-MM-dd HH:mm:ss');
}
