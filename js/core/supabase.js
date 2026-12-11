import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm';
import { config, isConfigured } from '../config.js';

// One shared client. Sessions persist in localStorage and refresh automatically.
export const supabase = isConfigured()
  ? createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;
export { isConfigured };

// Throws a readable Error when a query fails.
export function unwrap({ data, error }) {
  if (error) throw new Error(friendly(error));
  return data;
}
export function friendly(error) {
  const m = error.message || String(error);
  if (/row-level security|permission denied/i.test(m)) return 'You do not have permission to do that.';
  if (/duplicate key|unique/i.test(m)) return 'That name is already in use.';
  if (/foreign key|violates/i.test(m) && /rank/i.test(m)) return 'That rank is still assigned to someone.';
  if (/one active management/i.test(m)) return 'There must always be one active management account.';
  if (/hours_in_order/.test(m)) return 'Closing time must be after opening time.';
  return m;
}
