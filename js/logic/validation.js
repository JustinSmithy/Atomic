// Pure validation, used by the forms before anything is sent. The database enforces the
// same rules again (CHECK constraints), so these are for fast, friendly feedback only.
const clean = (v) => (v == null ? '' : String(v).trim());
const result = (errors, values) => ({ ok: Object.keys(errors).length === 0, errors, values });

export function validateService(f) {
  const errors = {}, name = clean(f.name), price = Number(f.price), mins = Number(f.duration_minutes);
  if (!name || name.length > 80) errors.name = 'Enter a name (up to 80 characters).';
  if (!Number.isFinite(price) || price < 0) errors.price = 'Price must be zero or more.';
  if (!Number.isInteger(mins) || mins < 15 || mins > 1440) errors.duration_minutes = 'Length must be 15 to 1440 minutes.';
  return result(errors, { name, category: clean(f.category) || null, price, duration_minutes: mins });
}

export function validateHours(open, close) {
  const o = clean(open), c = clean(close);
  if (!o && !c) return result({}, { open_time: null, close_time: null });
  const errors = {};
  if (!o || !c) errors.hours = 'Set both opening and closing time.';
  else if (c <= o) errors.hours = 'Closing time must be after opening time.';
  return result(errors, { open_time: o || null, close_time: c || null });
}

export function validateBusiness(f) {
  const errors = {};
  const name = clean(f.business_name);
  if (!name || name.length > 80) errors.business_name = 'Enter the business name.';
  const email = clean(f.email);
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.email = 'Enter a valid email address.';
  const rate = clean(f.labour_rate) === '' ? null : Number(f.labour_rate);
  if (rate !== null && (!Number.isFinite(rate) || rate < 0)) errors.labour_rate = 'Rate must be zero or more.';
  const cap = clean(f.booking_capacity) === '' ? null : Number(f.booking_capacity);
  if (cap !== null && (!Number.isInteger(cap) || cap < 1 || cap > 200)) errors.booking_capacity = 'Capacity must be 1 to 200.';
  return result(errors, {
    business_name: name, address: clean(f.address) || null, phone: clean(f.phone) || null,
    email: email || null, discord: clean(f.discord) || null, labour_rate: rate, booking_capacity: cap,
    invoice_note: clean(f.invoice_note) || null,
  });
}

export function validateEmployee(f) {
  const errors = {}, name = clean(f.character_name), email = clean(f.email);
  if (!name || name.length > 80) errors.character_name = 'Enter the character name.';
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.email = 'Enter a valid email address.';
  if (!['management', 'mechanic'].includes(f.access_role)) errors.access_role = 'Choose an access role.';
  if (!['active', 'on_leave', 'former'].includes(f.status)) errors.status = 'Choose a status.';
  if (f.start_date && !/^\d{4}-\d{2}-\d{2}$/.test(f.start_date)) errors.start_date = 'Use a valid date.';
  return result(errors, {
    character_name: name, email: email || null, rank_id: f.rank_id || null,
    start_date: f.start_date || null, status: f.status, access_role: f.access_role,
  });
}

export function validateNamed(name, max = 40) {
  const n = clean(name);
  return n && n.length <= max ? { ok: true, value: n } : { ok: false, error: `Enter a name (up to ${max} characters).` };
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export function validateImage(file, maxBytes) {
  if (!file) return 'Choose an image.';
  if (!IMAGE_TYPES.includes(file.type)) return 'Use a JPG, PNG or WebP image.';
  if (file.size > maxBytes) return `Image must be under ${Math.round(maxBytes / 1048576)} MB.`;
  return null;
}
export const extFor = (type) => ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[type]);
