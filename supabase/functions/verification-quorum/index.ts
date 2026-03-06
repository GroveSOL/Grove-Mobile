/**
 * Supabase Edge Function: verification-quorum
 *
 * Checks if a check-in has reached the required approval quorum.
 * - APPROVED: marks check-in APPROVED, increments completed_check_ins,
 *             increments commitment.pending_skr_reward by skr_reward_per_checkin,
 *             checks if all check-ins are done → marks commitment COMPLETED
 *             and sends push notification.
 * - REJECTED: marks check-in REJECTED, resets streak, increments missed_check_ins.
 * - PENDING: quorum not yet reached.
 *
 * Called on every verification_votes INSERT via database trigger or cron.
 */
import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/** Commitment status integers (mirrors CommitmentStatus enum) */
const COMMITMENT_STATUS = {
  PENDING_POD: 0,
  ACTIVE: 1,
  COMPLETED: 2,
  FAILED: 3,
  VOIDED: 4,
  SLASHED: 5,
} as const;

interface QuorumRequest {
  checkInRecordId: string;
}

serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceKey) throw new Error('Missing env vars');

    const supabase = createClient(supabaseUrl, serviceKey);
    const { checkInRecordId } = (await req.json()) as QuorumRequest;

    // ── Fetch check-in + commitment ────────────────────────────────────────
    const { data: checkIn, error } = await supabase
      .from('check_in_records')
      .select(`
        *,
        commitments (
          required_approvals,
          pod_size,
          status,
          total_check_ins_required,
          completed_check_ins,
          skr_reward_per_checkin,
          creator
        )
      `)
      .eq('id', checkInRecordId)
      .single();

    if (error || !checkIn) {
      return new Response(JSON.stringify({ error: 'Check-in not found' }), {
        status: 404,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const commitment = checkIn.commitments as {
      required_approvals: number;
      pod_size: number;
      status: number | string;
      total_check_ins_required: number;
      completed_check_ins: number;
      skr_reward_per_checkin: string;
      creator: string;
    } | null;

    const requiredApprovals = commitment?.required_approvals ?? 2;
    const podSize = commitment?.pod_size ?? 3;
    const requiredRejections = podSize - requiredApprovals + 1;

    // ── APPROVED quorum ────────────────────────────────────────────────────
    if (checkIn.approvals_received >= requiredApprovals) {
      // Mark check-in APPROVED
      await supabase
        .from('check_in_records')
        .update({ status: 'APPROVED' })
        .eq('id', checkInRecordId);

      // Increment completed check-ins + update streak
      await supabase.rpc('increment_completed_checkins', {
        commitment_id: checkIn.commitment_id,
      });

      // Increment pending_skr_reward by skr_reward_per_checkin
      const perCheckin = commitment?.skr_reward_per_checkin ?? '0';
      if (perCheckin !== '0') {
        await supabase.rpc('increment_pending_skr', {
          commitment_id: checkIn.commitment_id,
          amount: perCheckin,
        });
      }

      // Check if all check-ins are now completed → mark COMPLETED
      const newCompletedCount = (commitment?.completed_check_ins ?? 0) + 1;
      const totalRequired = commitment?.total_check_ins_required ?? 0;

      if (newCompletedCount >= totalRequired && totalRequired > 0) {
        await supabase
          .from('commitments')
          .update({ status: COMMITMENT_STATUS.COMPLETED })
          .eq('id', checkIn.commitment_id);

        // Send "commitment complete" push notification to creator
        const creatorWallet = commitment?.creator;
        if (creatorWallet) {
          await sendCompletionPushNotification(supabase, checkIn.commitment_id, creatorWallet);
        }
      }

      return new Response(
        JSON.stringify({ result: 'APPROVED', checkInId: checkInRecordId }),
        { headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    // ── REJECTED quorum ────────────────────────────────────────────────────
    if (checkIn.rejections_received >= requiredRejections) {
      await supabase
        .from('check_in_records')
        .update({ status: 'REJECTED' })
        .eq('id', checkInRecordId);

      // Reset streak, increment missed
      await supabase
        .from('commitments')
        .update({ current_streak: 0 })
        .eq('id', checkIn.commitment_id);

      const { data: currentCommitment } = await supabase
        .from('commitments')
        .select('missed_check_ins')
        .eq('id', checkIn.commitment_id)
        .single();

      if (currentCommitment) {
        await supabase
          .from('commitments')
          .update({ missed_check_ins: (currentCommitment.missed_check_ins as number) + 1 })
          .eq('id', checkIn.commitment_id);
      }

      return new Response(
        JSON.stringify({ result: 'REJECTED', checkInId: checkInRecordId }),
        { headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    // ── PENDING: quorum not reached ────────────────────────────────────────
    return new Response(
      JSON.stringify({ result: 'PENDING', checkInId: checkInRecordId }),
      { headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});

/**
 * Send a push notification to the commitment creator when all check-ins are approved.
 */
async function sendCompletionPushNotification(
  supabase: ReturnType<typeof createClient>,
  commitmentId: string,
  creatorWallet: string,
): Promise<void> {
  const { data: subs } = await supabase
    .from('notification_subscriptions')
    .select('push_token, notify_on')
    .eq('wallet', creatorWallet)
    .eq('commitment_id', commitmentId);

  if (!subs || subs.length === 0) return;

  for (const sub of subs as Array<{ push_token: string; notify_on: string[] }>) {
    if (!sub.notify_on.includes('completion')) continue;

    // Send via Expo Push API
    try {
      await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: sub.push_token,
          title: '🏆 Commitment Complete!',
          body: 'Your commitment is complete — claim your stake + $SKR reward!',
          data: { commitmentId, type: 'completion' },
          priority: 'high',
        }),
      });
    } catch {
      // Non-critical: notification failure should not block the main flow
    }
  }
}

