// Edge Function: invite-employee
// Sends a Supabase invitation email for an existing employee record and links the new
// account to it. Runs on Supabase's servers, so the service-role key never reaches a browser.
//
// Request (POST, Authorization: Bearer <signed-in management user's JWT>):
//   { "employee_id": "<uuid>", "email": "person@example.com" }
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.0';

const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('SITE_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const authHeader = req.headers.get('Authorization') ?? '';

  // 1. Who is asking? Check with the caller's own token, through the same security rules.
  const asCaller = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const { data: isMgmt, error: roleErr } = await asCaller.rpc('is_management');
  if (roleErr || isMgmt !== true) return json({ error: 'Management access required' }, 403);

  // 2. Validate input on the server.
  let body: { employee_id?: string; email?: string };
  try { body = await req.json(); } catch { return json({ error: 'Invalid request' }, 400); }
  const email = (body.email ?? '').trim().toLowerCase();
  const id = body.employee_id ?? '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Invalid employee' }, 400);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 120) return json({ error: 'Enter a valid email address' }, 400);

  // 3. Only now use the privileged client.
  const admin = createClient(url, service, { auth: { persistSession: false } });
  const { data: emp, error: empErr } = await admin.from('employees')
    .select('id, user_id, status').eq('id', id).maybeSingle();
  if (empErr || !emp) return json({ error: 'Employee not found' }, 404);
  if (emp.user_id) return json({ error: 'This employee already has an account' }, 409);
  if (emp.status === 'former') return json({ error: 'Former employees cannot be invited' }, 409);

  const redirectTo = Deno.env.get('SITE_URL') ? `${Deno.env.get('SITE_URL')}/staff/reset.html` : undefined;
  const { data: invited, error: invErr } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo });
  if (invErr || !invited?.user) return json({ error: invErr?.message ?? 'Could not send invitation' }, 400);

  const { error: linkErr } = await admin.from('employees').update({ user_id: invited.user.id, email }).eq('id', id);
  if (linkErr) return json({ error: 'Invitation sent but linking failed: ' + linkErr.message }, 500);
  return json({ ok: true });
});
