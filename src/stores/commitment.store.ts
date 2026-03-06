/**
 * Commitment state store for GROVE.
 * Optimistic UI state for active commitments.
 */
import { create } from 'zustand';
import type { Commitment } from '../types/commitment.types';

interface CommitmentState {
  /** All commitments for the connected wallet, keyed by ID */
  commitments: Record<string, Commitment>;
  /** IDs in display order */
  commitmentIds: string[];
  /** Whether commitments are being fetched */
  isLoading: boolean;
  /** Last fetch error */
  error: string | null;
  /** Set all commitments (replaces existing) */
  setCommitments: (commitments: Commitment[]) => void;
  /** Upsert a single commitment (optimistic update) */
  upsertCommitment: (commitment: Commitment) => void;
  /** Remove a commitment by ID */
  removeCommitment: (id: string) => void;
  /** Set loading state */
  setLoading: (isLoading: boolean) => void;
  /** Set error state */
  setError: (error: string | null) => void;
}

/** Zustand store for commitment state with optimistic UI support */
export const useCommitmentStore = create<CommitmentState>((set) => ({
  commitments: {},
  commitmentIds: [],
  isLoading: false,
  error: null,

  setCommitments: (commitments) =>
    set({
      commitments: Object.fromEntries(commitments.map((c) => [c.id, c])),
      commitmentIds: commitments.map((c) => c.id),
      isLoading: false,
      error: null,
    }),

  upsertCommitment: (commitment) =>
    set((state) => {
      const existing = state.commitmentIds.includes(commitment.id);
      return {
        commitments: { ...state.commitments, [commitment.id]: commitment },
        commitmentIds: existing
          ? state.commitmentIds
          : [commitment.id, ...state.commitmentIds],
      };
    }),

  removeCommitment: (id) =>
    set((state) => {
      const { [id]: _removed, ...rest } = state.commitments;
      return {
        commitments: rest,
        commitmentIds: state.commitmentIds.filter((cid) => cid !== id),
      };
    }),

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error, isLoading: false }),
}));
