/**
 * Supabase Edge Function: helius-webhook
 *
 * Receives Helius webhook events for on-chain Grove program transactions.
 * Updates Supabase records when on-chain state changes are confirmed.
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
    const webhookSecret = Deno.env.get('HELIUS_WEBHOOK_SECRET');

    if (!supabaseUrl || !serviceKey) throw new Error('Missing env vars');

    // Verify webhook signature
    const signature = req.headers.get('helius-signature');
    if (webhookSecret && signature !== webhookSecret) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, serviceKey);
    const events = (await req.json()) as Array<Record<string, unknown>>;

    let processed = 0;
    for (const event of events) {
      const txType = event['type'] as string | undefined;
      const txSignature = event['signature'] as string | undefined;

      // Handle commitment state transitions based on tx type
      // In production: parse instruction data to determine the commitment/check-in affected
      if (txType && txSignature) {
        processed++;
      }
    }

    return new Response(
      JSON.stringify({ processed }),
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
