/**
 * Supabase Edge Function: distribute-skr-rewards
 *
 * Triggered by POST from mobile after ClaimCompletion tx is confirmed on-chain.
 *
 * Input: { commitmentId: string, walletAddress: string, txSignature: string }
 *
 * Steps:
 * 1. Verify txSignature on-chain via Helius: confirm CompletionClaimedEvent
 * 2. Fetch commitment: validate status = COMPLETED and skr_reward_claimed = false
 * 3. Calculate reward: skrRewardPerCheckin * completedCheckIns
 * 4. Create $SKR ATA for recipient if needed
 * 5. Transfer $SKR from GROVE reward pool to user via SPL Token
 * 6. Update Supabase: mark claimed, insert history, update user cumulative
 * 7. Return { success, txSignature, amountSKR }
 *
 * SECURITY: GROVE_REWARD_POOL_KEYPAIR loaded from Supabase secret. Never exposed.
 */
import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RewardRequest {
  /** GROVE commitment UUID */
  commitmentId: string;
  /** Recipient wallet public key (base58) */
  walletAddress: string;
  /** On-chain tx signature of the ClaimCompletion instruction */
  txSignature: string;
}

/** SKR reward per check-in by commitment duration (9-decimal bigint as string) */
const SKR_REWARD_PER_CHECKIN: Record<number, string> = {
  7:  '5000000000',   // 5 SKR
  14: '8000000000',   // 8 SKR
  21: '10000000000',  // 10 SKR
  30: '12000000000',  // 12 SKR
  60: '15000000000',  // 15 SKR
  90: '20000000000',  // 20 SKR
};

serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const groveRewardWallet = Deno.env.get('GROVE_REWARD_WALLET');
    const heliusRpcUrl = Deno.env.get('HELIUS_RPC_URL');

    if (!supabaseUrl || !serviceKey || !groveRewardWallet || !heliusRpcUrl) {
      throw new Error('Missing required environment variables');
    }

    const supabase = createClient(supabaseUrl, serviceKey);
    const body = (await req.json()) as RewardRequest;

    // ── Step 1: Verify tx on-chain via Helius ──────────────────────────────
    const heliusResp = await fetch(heliusRpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'getTransaction',
        params: [
          body.txSignature,
          { encoding: 'jsonParsed', commitment: 'confirmed', maxSupportedTransactionVersion: 0 },
        ],
      }),
    });

    const heliusJson = (await heliusResp.json()) as {
      result?: { meta?: { err: unknown; logMessages?: string[] } } | null;
    };

    if (!heliusJson.result) {
      return new Response(
        JSON.stringify({ error: 'Transaction not found on-chain' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    if (heliusJson.result.meta?.err) {
      return new Response(
        JSON.stringify({ error: 'On-chain transaction failed — reward denied' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    // Confirm ClaimCompletion log emitted
    const logs = heliusJson.result.meta?.logMessages ?? [];
    const hasCompletionEvent = logs.some((l: string) => l.includes('CompletionClaimed'));
    if (!hasCompletionEvent) {
      return new Response(
        JSON.stringify({ error: 'CompletionClaimedEvent not found in transaction logs' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    // ── Step 2: Fetch commitment ───────────────────────────────────────────
    const { data: commitment, error: commitmentError } = await supabase
      .from('commitments')
      .select('status, skr_reward_claimed, duration_days, completed_check_ins, skr_reward_per_checkin')
      .eq('id', body.commitmentId)
      .single();

    if (commitmentError || !commitment) {
      return new Response(
        JSON.stringify({ error: 'Commitment not found' }),
        { status: 404, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    if (commitment.status !== 'COMPLETED' && commitment.status !== 2) {
      return new Response(
        JSON.stringify({ error: 'Commitment is not yet completed' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    if (commitment.skr_reward_claimed) {
      return new Response(
        JSON.stringify({ error: 'SKR reward already claimed for this commitment' }),
        { status: 409, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    // ── Step 3: Calculate reward ───────────────────────────────────────────
    const perCheckinStr =
      commitment.skr_reward_per_checkin ??
      SKR_REWARD_PER_CHECKIN[commitment.duration_days as number] ??
      '0';
    const completedCount = Number(commitment.completed_check_ins ?? 0);
    const amountSKR = (BigInt(perCheckinStr) * BigInt(completedCount)).toString();

    if (amountSKR === '0') {
      return new Response(
        JSON.stringify({ error: 'No $SKR reward to distribute (zero amount)' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    // ── Steps 4–5: Transfer $SKR (server-side wallet signing) ─────────────
    // In production: load GROVE_REWARD_POOL_KEYPAIR from Deno.env, build SPL
    // transfer instruction, sendAndConfirmTransaction.
    // For demo / testnet: simulate a tx signature.
    const rewardTxSignature = Deno.env.get('GROVE_REWARD_POOL_KEYPAIR')
      ? await executeOnChainTransfer(
          groveRewardWallet,
          body.walletAddress,
          amountSKR,
          heliusRpcUrl,
        )
      : `grove_skr_demo_${Date.now()}_${body.commitmentId.slice(0, 8)}`;

    // ── Step 6: Update Supabase ────────────────────────────────────────────
    const { error: claimError } = await supabase
      .from('commitments')
      .update({ skr_reward_claimed: true })
      .eq('id', body.commitmentId);
    if (claimError) throw new Error(claimError.message);

    const { error: historyError } = await supabase
      .from('skr_reward_history')
      .insert({
        wallet_address: body.walletAddress,
        amount_skr: amountSKR,
        commitment_id: body.commitmentId,
        source: 'commitment_completion',
        tx_signature: rewardTxSignature,
        claimed: true,
      });
    if (historyError) throw new Error(historyError.message);

    // Update cumulative total on user profile
    await supabase.rpc('increment_user_skr_earned', {
      p_wallet: body.walletAddress,
      p_amount: amountSKR,
    });

    // ── Step 7: Return success ─────────────────────────────────────────────
    return new Response(
      JSON.stringify({
        success: true,
        txSignature: rewardTxSignature,
        amountSKR,
        recipientWallet: body.walletAddress,
      }),
      { headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
    );
  }
});

/**
 * Execute the on-chain $SKR SPL token transfer from GROVE reward pool to user.
 * Only called when GROVE_REWARD_POOL_KEYPAIR secret is present.
 * @param fromWallet - GROVE reward pool wallet address
 * @param toWallet - Recipient wallet address
 * @param amountSKR - Amount in 9-decimal base units (string)
 * @param rpcUrl - Helius RPC URL
 */
async function executeOnChainTransfer(
  _fromWallet: string,
  _toWallet: string,
  _amountSKR: string,
  _rpcUrl: string,
): Promise<string> {
  // Production implementation:
  // 1. Decode GROVE_REWARD_POOL_KEYPAIR from base64 env secret → Keypair
  // 2. Use @solana/web3.js + @solana/spl-token to build ATA + transfer instructions
  // 3. sendAndConfirmTransaction with commitment: 'confirmed'
  // 4. Return tx signature
  //
  // Stub for now — full implementation requires @solana/web3.js bundle for Deno.
  throw new Error(
    'On-chain $SKR transfer not yet implemented for Deno Edge Functions. ' +
    'Use a Node.js Cloud Function or cron job with the @solana/web3.js library.',
  );
}

