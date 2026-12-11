import { supabase } from './supabase.js';

export async function signIn(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(/invalid login/i.test(error.message) ? 'Email or password is not correct.' : error.message);
}
export const signOut = async () => { await supabase.auth.signOut(); };
export async function requestReset(email, redirectTo) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
  if (error) throw new Error(error.message);
}
export async function setPassword(password) {
  if (password.length < 10) throw new Error('Use at least 10 characters.');
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(error.message);
}
export async function getSession() { return (await supabase.auth.getSession()).data.session; }

// The signed-in person's employee record. Row level security returns nothing for
// someone who has no active staff record, so "null" means "no staff access".
export async function currentEmployee() {
  const session = await getSession();
  if (!session) return null;
  const { data } = await supabase.from('employees')
    .select('id, employee_no, character_name, access_role, status, photo_path, start_date, email, rank:employee_ranks(name)')
    .eq('user_id', session.user.id).maybeSingle();
  return data ?? null;
}
export const isManagement = (me) => me?.access_role === 'management';
