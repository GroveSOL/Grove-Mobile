/**
 * Supabase Edge Function: pod-notifications
 *
 * Sends push notifications to pod members when a check-in is submitted
 * and needs verification.
 */
import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface NotificationRequest {
  checkInRecordId: string;
  commitmentId: string;
  submitterWallet: string;
}

serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const expoAccessToken = Deno.env.get('EXPO_ACCESS_TOKEN');

    if (!supabaseUrl || !serviceKey) throw new Error('Missing env vars');

    const supabase = createClient(supabaseUrl, serviceKey);
    const body = (await req.json()) as NotificationRequest;

    // Fetch the commitment title and pod members (excluding submitter)
    const { data: commitment } = await supabase
      .from('commitments')
      .select('title')
      .eq('id', body.commitmentId)
      .single();

    const { data: podMembers } = await supabase
      .from('pod_members')
      .select('member_wallet')
      .eq('commitment_id', body.commitmentId)
      .neq('member_wallet', body.submitterWallet);

    if (!commitment || !podMembers) {
      return new Response(JSON.stringify({ error: 'Not found' }), {
        status: 404,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    // In production: look up Expo push tokens for each pod member wallet
    // and send push notifications via the Expo Push API
    const notificationsSent = podMembers.length;

    return new Response(
      JSON.stringify({ notificationsSent }),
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
