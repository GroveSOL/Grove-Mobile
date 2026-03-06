/**
 * Proof media types for GROVE check-in submissions.
 */

/** Type of proof media uploaded for a check-in */
export type ProofMediaType = 'photo' | 'video';

/** A proof media item captured or selected for a check-in */
export interface ProofMedia {
  /** Local URI for the media file (before upload) */
  localUri: string;
  /** Supabase Storage URI after upload, null before upload */
  remoteUri: string | null;
  type: ProofMediaType;
  /** File size in bytes */
  sizeBytes: number;
  /** Duration in seconds, only applicable for video */
  durationSeconds: number | null;
  /** Width in pixels, null for video */
  width: number | null;
  /** Height in pixels, null for video */
  height: number | null;
  capturedAt: string;
}

/** Upload progress state for proof media */
export interface ProofUploadState {
  status: 'idle' | 'uploading' | 'success' | 'error';
  progressPct: number;
  remoteUri: string | null;
  error: string | null;
}

/** Proof submission payload for a check-in */
export interface ProofSubmission {
  checkInId: string;
  commitmentId: string;
  mediaType: ProofMediaType;
  mediaUri: string;
  note: string | null;
  capturedAt: string;
}

/** Constraints on proof capture */
export interface ProofConstraints {
  allowPhoto: boolean;
  allowVideo: boolean;
  maxVideoSeconds: number;
  maxFileSizeMb: number;
  requireNote: boolean;
  noteMinLength: number;
}
