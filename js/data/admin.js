// Staff-side data access. Every call goes through row level security: the checks
// here and in the UI are convenience, the database is the real gatekeeper.
import { supabase, unwrap } from '../core/supabase.js';

export const loadSettings = async () => unwrap(await supabase.from('business_settings').select('*').single());
export const saveSettings = async (patch) => unwrap(await supabase.from('business_settings').update(patch).eq('id', true).select().single());

const list = (table, order = 'sort_order') => async () => unwrap(await supabase.from(table).select('*').order(order).order('id'));
export const loadServicesAll = async () => unwrap(await supabase.from('services').select('*').order('sort_order').order('name'));
export const loadBays = list('bays');
export const loadRanks = list('employee_ranks');
export const loadVacancies = list('vacancies');

export const addRow = async (table, row) => unwrap(await supabase.from(table).insert(row).select().single());
export const updateRow = async (table, id, patch) => unwrap(await supabase.from(table).update(patch).eq('id', id).select().single());
export const deleteRow = async (table, id) => unwrap(await supabase.from(table).delete().eq('id', id));

export const loadEmployees = async () => unwrap(await supabase.from('employees')
  .select('*, rank:employee_ranks(id, name)').order('employee_no'));
export const loadEmployee = async (id) => unwrap(await supabase.from('employees')
  .select('*, rank:employee_ranks(id, name)').eq('id', id).maybeSingle());
export const loadAudit = async (limit = 25) => unwrap(await supabase.from('audit_log')
  .select('id, occurred_at, actor_name, action, table_name, new_data, old_data').order('occurred_at', { ascending: false }).limit(limit));

export async function inviteEmployee(employeeId, email) {
  const { data, error } = await supabase.functions.invoke('invite-employee', { body: { employee_id: employeeId, email } });
  if (error) {
    let msg = error.message;
    try { msg = (await error.context.json()).error || msg; } catch { /* keep default */ }
    throw new Error(msg);
  }
  return data;
}

// Employee photos: private bucket, shown through short-lived signed links.
export async function uploadEmployeePhoto(employeeId, file, ext) {
  const path = `${employeeId}/photo-${Date.now()}.${ext}`;
  const up = await supabase.storage.from('employee-photos').upload(path, file, { contentType: file.type });
  if (up.error) throw new Error(up.error.message);
  await updateRow('employees', employeeId, { photo_path: path });
  return path;
}
export async function photoUrl(path) {
  if (!path) return null;
  const { data } = await supabase.storage.from('employee-photos').createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}
