import { supabase } from '../core/supabase.js';
import { config } from '../config.js';

// Built-in images ship with the site. A row in website_content (written when management
// uploads a replacement) overrides them; delete the row to go back to the built-in file.
export const DEFAULT_IMAGES = {
  hero_image: 'assets/brand/hero.jpg',
  banner_image: 'assets/brand/banner.jpg',
  logo_public: 'assets/brand/logo_public.png',
  logo_staff: 'assets/brand/logo_staff.png',
};
export const IMAGE_LABELS = {
  hero_image: 'Home page photo', banner_image: 'Banner photo', logo_public: 'Logo (website)', logo_staff: 'Logo (staff portal)',
};
export const publicUrl = (path) => `${config.supabaseUrl}/storage/v1/object/public/brand/${encodeURI(path)}`;

// base = path from the current page to the site root ('' for /, '../' for /staff/)
export function imageUrl(content, key, base = '') {
  const custom = content?.[key];
  return custom ? publicUrl(custom) : base + DEFAULT_IMAGES[key];
}

export async function uploadBrandImage(key, file, ext) {
  const path = `${key}-${Date.now()}.${ext}`;
  const up = await supabase.storage.from('brand').upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) throw new Error(up.error.message);
  return path;
}
