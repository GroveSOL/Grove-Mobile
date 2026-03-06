/**
 * Commitment configuration constants for GROVE.
 */
import type { CommitmentDurationDays, PodSize, SlashPercent } from '../types/commitment.types';
import { CommitmentCategory, CommitmentFrequency } from '../types/commitment.types';

/** Valid commitment durations in days */
export const VALID_DURATION_DAYS: CommitmentDurationDays[] = [7, 14, 21, 30, 60, 90];

/** Valid pod sizes */
export const VALID_POD_SIZES: PodSize[] = [3, 4, 5];

/** Valid slash percentages per missed check-in */
export const VALID_SLASH_PERCENTS: SlashPercent[] = [5, 10, 20, 50, 100];

/** Max title length for a commitment */
export const COMMITMENT_TITLE_MAX_LENGTH = 80;

/** Max description length for a commitment */
export const COMMITMENT_DESCRIPTION_MAX_LENGTH = 300;

/** Hours a pod member has to verify a check-in */
export const VERIFICATION_WINDOW_HOURS = 24;

/** Maximum video proof duration in seconds */
export const MAX_PROOF_VIDEO_SECONDS = 30;

/** Maximum proof file size in bytes (50 MB) */
export const MAX_PROOF_FILE_SIZE_BYTES = 50 * 1024 * 1024;

/** Category display metadata */
export const CATEGORY_METADATA: Record<
  CommitmentCategory,
  { label: string; emoji: string; description: string }
> = {
  [CommitmentCategory.FITNESS]: {
    label: 'Fitness',
    emoji: '💪',
    description: 'Workouts, runs, yoga, steps',
  },
  [CommitmentCategory.MINDFULNESS]: {
    label: 'Mindfulness',
    emoji: '🧘',
    description: 'Meditation, journaling, breathwork',
  },
  [CommitmentCategory.LEARNING]: {
    label: 'Learning',
    emoji: '📚',
    description: 'Reading, courses, language practice',
  },
  [CommitmentCategory.NUTRITION]: {
    label: 'Nutrition',
    emoji: '🥗',
    description: 'Diet, meal prep, hydration',
  },
  [CommitmentCategory.CRAFT]: {
    label: 'Craft',
    emoji: '🎨',
    description: 'Music, art, writing, coding',
  },
  [CommitmentCategory.SOBRIETY]: {
    label: 'Sobriety',
    emoji: '🌿',
    description: 'Alcohol, nicotine, or substance breaks',
  },
  [CommitmentCategory.FINANCE]: {
    label: 'Finance',
    emoji: '💰',
    description: 'Saving, spending limits, investing',
  },
  [CommitmentCategory.CUSTOM]: {
    label: 'Custom',
    emoji: '⭐',
    description: 'Your own personal goal',
  },
};

/** Frequency display metadata */
export const FREQUENCY_METADATA: Record<
  CommitmentFrequency,
  { label: string; checksPerWeek: number; checksPerDuration: (days: CommitmentDurationDays) => number }
> = {
  [CommitmentFrequency.DAILY]: {
    label: 'Daily',
    checksPerWeek: 7,
    checksPerDuration: (days) => days,
  },
  [CommitmentFrequency.THREE_PER_WEEK]: {
    label: '3× per week',
    checksPerWeek: 3,
    checksPerDuration: (days) => Math.floor((days / 7) * 3),
  },
  [CommitmentFrequency.WEEKLY]: {
    label: 'Weekly',
    checksPerWeek: 1,
    checksPerDuration: (days) => Math.floor(days / 7),
  },
};
