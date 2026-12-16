import test from 'node:test';
import assert from 'node:assert/strict';

import { minutesOf, clockOf, cleanRule, solarTimes, contextFor, dueRules, ruleMinute, describeRule } from '../js/rules.js';

const CTX = { now: new Date(2026, 0, 5, 9, 5), minutes: 545, weekday: 1, dateKey: '2026-01-05', stamp: '2026-01-05T09:05', sunrise: 420, sunset: 1050 };

test('minutesOf / clockOf round-trip', () => {
  assert.equal(minutesOf('09:05'), 545);
  assert.equal(clockOf(545), '09:05');
  assert.equal(minutesOf('bad'), null);
});

test('cleanRule validates actions, values, days and ids', () => {
  assert.equal(cleanRule(null), null);
  assert.equal(cleanRule({ action: 'night', value: 'bogus' }).value, 'on');
  assert.equal(cleanRule({ action: 'focus', value: 'off' }).value, 'start');
  assert.equal(cleanRule({ action: 'mode', value: '<script>work' }).value, 'scriptwork');
  assert.deepEqual(cleanRule({ days: [1, 1, 9] }).days, [1]);
  assert.deepEqual(cleanRule({ days: [] }).days, []);
  assert.equal(cleanRule({ at: '99:99' }).at, '09:00');
  assert.equal(cleanRule({ enabled: false }).enabled, false);
});

test('solarTimes produces a sane day for a mid-latitude city', () => {
  const { sunrise, sunset } = solarTimes(new Date(2026, 5, 15), 31.5, 74.3, 300); // UTC+5
  assert.ok(Number.isFinite(sunrise) && Number.isFinite(sunset));
  assert.ok(sunrise > 180 && sunrise < 480, `sunrise ${sunrise}`);
  assert.ok(sunset > 900 && sunset < 1260, `sunset ${sunset}`);
  assert.ok(sunrise < sunset);
});

test('contextFor is deterministic and location-aware', () => {
  const c = contextFor(new Date(2026, 0, 5, 9, 5), { lat: 31.5, lon: 74.3 });
  assert.equal(c.minutes, 545);
  assert.equal(c.weekday, 1);
  assert.ok(c.sunrise != null && c.sunset != null);
  const pk = contextFor(new Date('2026-06-15T12:00:00.000Z'), { lat: 31.5, lon: 74.3, timezone: 'Asia/Karachi' });
  assert.equal(pk.solarMinutes, 17 * 60); // noon UTC is 17:00 at UTC+5
  assert.equal(pk.solarWeekday, 1); // Monday at the location
  assert.ok(pk.sunrise > 180 && pk.sunrise < 480);
  assert.equal(contextFor(new Date(2026, 0, 5, 9, 5), null).sunset, null);
});

test('dueRules fires once per minute, on the right days, and only when enabled', () => {
  const rules = [
    cleanRule({ id: 'a', kind: 'time', at: '09:05', action: 'mode', value: 'work' }),
    cleanRule({ id: 'b', kind: 'time', at: '09:05', days: [0], action: 'night', value: 'on' }),
    cleanRule({ id: 'c', kind: 'time', at: '10:00', action: 'widgets', value: 'off' }),
    cleanRule({ id: 'd', kind: 'time', at: '09:05', enabled: false, action: 'focus', value: 'start' }),
  ];
  assert.deepEqual(dueRules(rules, CTX).map((r) => r.id), ['a']);
  rules[0].lastRun = CTX.stamp;
  assert.deepEqual(dueRules(rules, CTX), []);
  assert.equal(ruleMinute(cleanRule({ kind: 'sunset' }), CTX), 1050);
  assert.equal(ruleMinute(cleanRule({ kind: 'sunrise' }), { sunrise: null }), null);
  const solarCtx = { ...CTX, solarWeekday: 1, solarMinutes: 1050, solarStamp: '2026-01-05T17:30' };
  const sunset = cleanRule({ id: 'sun', kind: 'sunset', days: [1], action: 'night', value: 'on' });
  assert.deepEqual(dueRules([sunset], solarCtx).map((r) => r.id), ['sun']);
  assert.deepEqual(dueRules([cleanRule({ ...sunset, days: [] })], solarCtx), []);
});

test('describeRule is human-readable', () => {
  const r = cleanRule({ kind: 'time', at: '09:00', action: 'mode', value: 'work' });
  assert.match(describeRule(r, (id) => (id === 'work' ? 'Work' : id)), /switch to Work at 09:00, every day/);
});
