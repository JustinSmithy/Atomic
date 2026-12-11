import test from 'node:test';
import assert from 'node:assert/strict';
import * as v from '../js/logic/validation.js';
import { hoursText, durationText, money, initials } from '../js/core/format.js';
import { html, raw } from '../js/core/dom.js';

test('service validation mirrors the database rules', () => {
  assert.ok(v.validateService({ name: 'Full service', price: '1200', duration_minutes: '120' }).ok);
  assert.ok(!v.validateService({ name: '  ', price: 5, duration_minutes: 30 }).ok);
  assert.ok(!v.validateService({ name: 'x', price: -1, duration_minutes: 30 }).ok);
  assert.ok(!v.validateService({ name: 'x', price: 1, duration_minutes: 10 }).ok);
  assert.equal(v.validateService({ name: ' Tune ', price: 1, duration_minutes: 60 }).values.name, 'Tune');
});
test('opening hours must be both set, or both empty, and in order', () => {
  assert.ok(v.validateHours('', '').ok);
  assert.ok(!v.validateHours('09:00', '').ok);
  assert.ok(!v.validateHours('18:00', '09:00').ok);
  assert.ok(v.validateHours('09:00', '18:00').ok);
});
test('business and employee forms', () => {
  assert.ok(!v.validateBusiness({ business_name: '' }).ok);
  assert.ok(!v.validateBusiness({ business_name: 'A', booking_capacity: 0 }).ok);
  assert.equal(v.validateBusiness({ business_name: 'A', labour_rate: '' }).values.labour_rate, null);
  assert.ok(!v.validateEmployee({ character_name: 'A', access_role: 'owner', status: 'active' }).ok);
  assert.ok(v.validateEmployee({ character_name: 'A', access_role: 'mechanic', status: 'active', email: 'a@b.co' }).ok);
});
test('image uploads are limited by type and size', () => {
  assert.match(v.validateImage({ type: 'image/gif', size: 1 }, 100), /JPG/);
  assert.match(v.validateImage({ type: 'image/png', size: 500 }, 100), /under/);
  assert.equal(v.validateImage({ type: 'image/png', size: 50 }, 100), null);
});
test('formatting helpers', () => {
  assert.equal(hoursText('09:00:00', '18:00:00'), '9:00 AM to 6:00 PM');
  assert.equal(durationText(90), '1.5 h'); assert.equal(durationText(45), '45 min');
  assert.equal(money(-3950), '-$3,950'); assert.equal(initials('Jay Morales'), 'JM');
});
test('html template escapes untrusted text', () => {
  const evil = '<img src=x onerror=alert(1)>';
  assert.ok(!html`<p>${evil}</p>`.toString().includes('<img'));
  assert.equal(html`<b>${raw('<i>ok</i>')}</b>`.toString(), '<b><i>ok</i></b>');
});
