/**
 * Supabase Edge Function: check-in-deadline
 *
 * Cron job (every 15 minutes) that marks overdue check-ins as MISSED
 * and triggers slash logic for commitments with missed deadlines.
 */
import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceKey) throw new Error('Missing env vars');

    const supabase = createClient(supabaseUrl, serviceKey);
    const now = new Date().toISOString();

    // Find all PENDING check-ins that have passed their verification deadline
    const { data: overdueCheckIns, error } = await supabase
      .from('check_in_records')
      .select('id, commitment_id')
      .in('status', ['PENDING', 'SUBMITTED'])
      .lt('verification_deadline', now);

    if (error) throw new Error(error.message);

    let markedMissed = 0;
    for (const checkIn of overdueCheckIns ?? []) {
      // Mark as MISSED
      await supabase
        .from('check_in_records')
        .update({ status: 'MISSED' })
        .eq('id', checkIn.id);

      // Increment missed check-ins and reset streak on commitment
      await supabase
        .from('commitments')
        .update({
          missed_check_ins: supabase.rpc('increment_missed_checkins', {
            commitment_id: checkIn.commitment_id,
          }),
          current_streak: 0,
          // Forfeit $SKR reward on any miss
          pending_skr_reward: '0',
        })
        .eq('id', checkIn.commitment_id)
        .eq('status', 'ACTIVE');

      markedMissed++;
    }

    return new Response(
      JSON.stringify({ markedMissed, processedAt: now }),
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
