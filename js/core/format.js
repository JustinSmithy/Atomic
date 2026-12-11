export const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('');
export const money = (n) => (n == null ? '' : (n < 0 ? '-' : '') + '$' + Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','));
// '09:00:00' or '09:00' -> '9:00 AM'
export function time12(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
export const hoursText = (open, close) => (open && close ? `${time12(open)} to ${time12(close)}` : '');
export const durationText = (mins) => (mins % 60 === 0 ? `${mins / 60} h` : mins < 60 ? `${mins} min` : `${(mins / 60).toFixed(1).replace('.0', '')} h`);
export const dateText = (iso) => (iso ? new Date(iso + (iso.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
export const dateTimeText = (iso) => new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
export const STATUS_LABEL = { active: 'Active', on_leave: 'On leave', former: 'Former' };
export const STATUS_DOT = { active: 'green', on_leave: 'yellow', former: '' };
export const ROLE_LABEL = { management: 'Management', mechanic: 'Mechanic' };
