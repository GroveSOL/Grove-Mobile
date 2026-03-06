/**
 * Hook to claim $SKR rewards from the GROVE reward pool on commitment completion.
 * Calls the Supabase Edge Function which transfers $SKR from GROVE's reward wallet.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../services/supabase';
import { useSKRStore } from '../../stores/skr.store';
import { useWalletStore } from '../../stores/wallet.store';

export interface ClaimSKRRewardInput {
  commitmentId: string;
  rewardEntryId: string;
}

export interface ClaimSKRRewardResult {
  txSignature: string;
  amountSKR: bigint;
}

/**
 * Mutation hook to claim $SKR rewards from the GROVE reward pool.
 * The actual SPL transfer is executed by the distribute-skr-rewards Edge Function
 * using the GROVE reward wallet private key stored as a Supabase secret.
 */
export function useClaimSKRReward() {
  const queryClient = useQueryClient();
  const walletAddress = useWalletStore((s) => s.walletAddress);
  const { markRewardClaimed } = useSKRStore();

  return useMutation({
    mutationFn: async (
      input: ClaimSKRRewardInput,
    ): Promise<ClaimSKRRewardResult> => {
      if (!walletAddress) throw new Error('Wallet not connected');

      const { data, error } = await supabase.functions.invoke(
        'distribute-skr-rewards',
        {
          body: {
            commitmentId: input.commitmentId,
            rewardEntryId: input.rewardEntryId,
            recipientWallet: walletAddress,
          },
        },
      );

      if (error) throw new Error(error.message);

      const result = data as { txSignature: string; amountSKR: string };
      return {
        txSignature: result.txSignature,
        amountSKR: BigInt(result.amountSKR),
      };
    },

    onSuccess: (result, variables) => {
      markRewardClaimed(variables.rewardEntryId, result.txSignature);
      void queryClient.invalidateQueries({ queryKey: ['skr-balance', walletAddress] });
      void queryClient.invalidateQueries({ queryKey: ['skr-rewards', walletAddress] });
    },
  });
}
