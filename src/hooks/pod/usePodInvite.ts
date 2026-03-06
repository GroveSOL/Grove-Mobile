/**
 * Hook to send and manage pod invites.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../services/supabase';
import { useWalletStore } from '../../stores/wallet.store';

export interface SendPodInviteInput {
  commitmentId: string;
  invitedWallet: string;
}

/**
 * Mutation hook to send a pod invite to a wallet address.
 */
export function usePodInvite() {
  const queryClient = useQueryClient();
  const walletAddress = useWalletStore((s) => s.walletAddress);

  return useMutation({
    mutationFn: async (input: SendPodInviteInput): Promise<string> => {
      if (!walletAddress) throw new Error('Wallet not connected');

      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

      const { data, error } = await supabase
        .from('pod_invites')
        .insert({
          commitment_id: input.commitmentId,
          invited_by: walletAddress,
          invited_wallet: input.invitedWallet,
          status: 'PENDING',
          expires_at: expiresAt,
        })
        .select()
        .single();

      if (error) throw new Error(error.message);
      return data.id;
    },

    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['pod-members'] });
    },
  });
}
