// Project connection settings. Both values are PUBLIC by design (the anon key only
// grants what row level security allows). NEVER put the service_role key here.
// Find them in Supabase: Project Settings > API.
export const config = {
  supabaseUrl: 'https://rkovryktdzhaqjikuzpi.supabase.co',
  supabaseAnonKey: 'sb_publishable_PJtBZWilVibJbtV62hU8WA_iSVXD3Ac',
};
export const isConfigured = () =>
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(config.supabaseUrl) && !config.supabaseUrl.includes('YOUR-PROJECT') &&
  config.supabaseAnonKey.length > 40 && !config.supabaseAnonKey.includes('YOUR-ANON');
