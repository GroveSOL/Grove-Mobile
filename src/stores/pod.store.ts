/**
 * Pod state store for GROVE.
 * Manages pending verifications and pod member state.
 */
import { create } from 'zustand';
import type { PendingVerification, PodMember } from '../types/pod.types';

interface PodState {
  /** Pending verifications for the connected user, keyed by check-in ID */
  pendingVerifications: Record<string, PendingVerification>;
  pendingVerificationIds: string[];
  /** Pod members per commitment, keyed by commitment ID */
  podMembersByCommitment: Record<string, PodMember[]>;
  isLoading: boolean;
  error: string | null;
  setPendingVerifications: (verifications: PendingVerification[]) => void;
  removeVerification: (checkInId: string) => void;
  setPodMembers: (commitmentId: string, members: PodMember[]) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
}

/** Zustand store for pod and verification state */
export const usePodStore = create<PodState>((set) => ({
  pendingVerifications: {},
  pendingVerificationIds: [],
  podMembersByCommitment: {},
  isLoading: false,
  error: null,

  setPendingVerifications: (verifications) =>
    set({
      pendingVerifications: Object.fromEntries(
        verifications.map((v) => [v.checkInRecord.id, v]),
      ),
      pendingVerificationIds: verifications.map((v) => v.checkInRecord.id),
      isLoading: false,
    }),

  removeVerification: (checkInId) =>
    set((state) => {
      const { [checkInId]: _removed, ...rest } = state.pendingVerifications;
      return {
        pendingVerifications: rest,
        pendingVerificationIds: state.pendingVerificationIds.filter((id) => id !== checkInId),
      };
    }),

  setPodMembers: (commitmentId, members) =>
    set((state) => ({
      podMembersByCommitment: {
        ...state.podMembersByCommitment,
        [commitmentId]: members,
      },
    })),

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error, isLoading: false }),
}));
