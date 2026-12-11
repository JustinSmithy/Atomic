import { supabase, unwrap } from '../core/supabase.js';

export const CONTENT_DEFAULTS = { hero_headline_1: 'Performance', hero_headline_2: 'Redefined', tagline: 'Servicing · Tuning · Repairs' };

export async function loadContent() {
  const rows = unwrap(await supabase.from('website_content').select('key, value'));
  return { ...CONTENT_DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
}
export async function setContent(key, value) {
  unwrap(await supabase.from('website_content').upsert({ key, value }, { onConflict: 'key' }));
}
export async function clearContent(key) {
  unwrap(await supabase.from('website_content').delete().eq('key', key));
}

const PUBLIC_COLUMNS = 'business_name, address, phone, email, discord, open_time, close_time';
export async function loadPublicInfo() {
  return unwrap(await supabase.from('business_settings').select(PUBLIC_COLUMNS).single());
}
export async function loadServices() {
  return unwrap(await supabase.from('services').select('id, name, category, price, duration_minutes').eq('is_active', true).order('sort_order').order('name'));
}
export async function loadOpenVacancies() {
  return unwrap(await supabase.from('vacancies').select('id, title, description, employment_type').eq('is_open', true).order('sort_order'));
}
