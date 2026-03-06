/**
 * General display formatting utilities for GROVE.
 */

/**
 * Truncate a base58 wallet address for display.
 * @param address - Full base58 public key string
 * @param prefixLen - Characters to show at start (default 4)
 * @param suffixLen - Characters to show at end (default 4)
 */
export function truncateAddress(address: string, prefixLen = 4, suffixLen = 4): string {
  if (address.length <= prefixLen + suffixLen + 3) return address;
  return `${address.slice(0, prefixLen)}...${address.slice(-suffixLen)}`;
}

/**
 * Format a number with commas for thousands separators.
 * @param value - Number to format
 * @param decimals - Decimal places (default 2)
 */
export function formatNumber(value: number, decimals = 2): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Format a USD value with $ prefix.
 * @param value - USD amount as a number
 * @param decimals - Decimal places (default 2)
 */
export function formatUsd(value: number, decimals = 2): string {
  return `$${formatNumber(value, decimals)}`;
}

/**
 * Format a percentage value.
 * @param value - Percentage as a number (0–100)
 * @param decimals - Decimal places (default 1)
 */
export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

/**
 * Format a streak count with a flame emoji for display.
 * @param streak - Current streak count
 */
export function formatStreak(streak: number): string {
  if (streak === 0) return '0 🔥';
  return `${streak} 🔥`;
}

/**
 * Truncate a string to a maximum length with ellipsis.
 * @param str - String to truncate
 * @param maxLength - Maximum length before truncation
 */
export function truncateText(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return `${str.slice(0, maxLength - 3)}...`;
}

/**
 * Format a completion rate (0–1) as a percentage string.
 * @param completed - Number of completed check-ins
 * @param total - Total check-ins required
 */
export function formatCompletionRate(completed: number, total: number): string {
  if (total === 0) return '0%';
  const rate = (completed / total) * 100;
  return `${Math.floor(rate)}%`;
}

/**
 * Format a date as a short locale string (e.g. "Feb 24").
 * @param isoString - ISO date string
 */
export function formatShortDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Format a date as a full locale string (e.g. "February 24, 2026").
 * @param isoString - ISO date string
 */
export function formatFullDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
