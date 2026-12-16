// Automation rules: pure evaluation + an on-device sunrise/sunset calculation.
// No DOM and no chrome.* here, so the whole file is unit-testable in Node.

export const ACTION_VALUES = {
  mode: null,          // any mode id
  night: ['on', 'off'],
  widgets: ['on', 'off'],
  focus: ['start'],
};
export const RULE_KINDS = ['time', 'sunset', 'sunrise'];
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]; // Sunday = 0, like Date.getDay()

const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const uid = () => Math.random().toString(36).slice(2, 10);

/** A rule from storage or a backup, reduced to fields we know are safe. */
export function cleanRule(r) {
  if (!obj(r)) return null;
  const action = Object.hasOwn(ACTION_VALUES, r.action) ? r.action : 'mode';
  const allowed = ACTION_VALUES[action];
  let value = typeof r.value === 'string' ? r.value.slice(0, 60) : '';
  if (action === 'mode') value = value.replace(/[^a-z0-9_-]/gi, '').slice(0, 60) || 'work';
  else if (!allowed.includes(value)) value = allowed[0];
  const days = Array.isArray(r.days)
    ? [...new Set(r.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort()
    : [...ALL_DAYS];
  return {
    id: typeof r.id === 'string' && /^[\w-]{1,60}$/.test(r.id) ? r.id : uid(),
    kind: RULE_KINDS.includes(r.kind) ? r.kind : 'time',
    at: /^([01]\d|2[0-3]):[0-5]\d$/.test(r.at) ? r.at : '09:00',
    days,
    action,
    value,
    enabled: r.enabled !== false,
    lastRun: typeof r.lastRun === 'string' ? r.lastRun.slice(0, 40) : '',
  };
}

export const minutesOf = (hhmm) => {
  const [h, m] = String(hhmm || '').split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};
export const clockOf = (mins) => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

/**
 * NOAA-style solar calculation. Returns local minutes after midnight.
 * Deliberately approximate (±2 min) — good enough for "at sunset" rules, and it
 * needs no network, no API key and no timezone database beyond Date.
 */
export function solarTimes(date, lat, lon, tzMinutes = -date.getTimezoneOffset()) {
  const rad = Math.PI / 180;
  const year = date.getFullYear();
  const start = Date.UTC(year, 0, 0);
  const day = Math.floor((Date.UTC(year, date.getMonth(), date.getDate()) - start) / 86400000);
  const g = (2 * Math.PI / 365) * (day - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
    - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g)
    - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
    - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosHa = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec);
  if (cosHa < -1 || cosHa > 1) return { sunrise: null, sunset: null }; // polar day/night
  const ha = Math.acos(cosHa) / rad;
  const tz = tzMinutes; // minutes ahead of UTC; passed explicitly in tests
  const wrap = (m) => ((Math.round(m) % 1440) + 1440) % 1440;
  return {
    sunrise: wrap(720 - 4 * (lon + ha) - eq + tz),
    sunset: wrap(720 - 4 * (lon - ha) - eq + tz),
  };
}

function partsForZone(date, timezone) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
    weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  return Object.fromEntries(parts.filter((p) => p.type !== 'literal').map((p) => [p.type, p.value]));
}

function offsetForZone(date, timezone) {
  try {
    const label = new Intl.DateTimeFormat('en', { timeZone: timezone, timeZoneName: 'shortOffset' })
      .formatToParts(date).find((p) => p.type === 'timeZoneName')?.value || 'GMT';
    const m = label.match(/(?:GMT|UTC)([+-])(\d{1,2})(?::?(\d{2}))?/i);
    if (!m) return 0;
    return (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +(m[3] || 0));
  } catch { return -date.getTimezoneOffset(); }
}

/** Everything a rule needs to decide, for one instant. Solar rules use the saved weather
 * location's IANA timezone when available; ordinary time rules always use the device clock. */
export function contextFor(now = new Date(), loc = null) {
  const minutes = now.getHours() * 60 + now.getMinutes();
  const pad = (n) => String(n).padStart(2, '0');
  const dateKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const stamp = `${dateKey}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  let solar = { sunrise: null, sunset: null };
  let solarMinutes = minutes, solarWeekday = now.getDay(), solarDateKey = dateKey;
  if (loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lon)) {
    let y = now.getFullYear(), mo = now.getMonth() + 1, d = now.getDate();
    let h = now.getHours(), m = now.getMinutes();
    const deviceOffset = -now.getTimezoneOffset();
    let tz = deviceOffset, hasZone = false;
    if (typeof loc.timezone === 'string' && loc.timezone) {
      try {
        const parts = partsForZone(now, loc.timezone);
        y = +parts.year; mo = +parts.month; d = +parts.day;
        h = +parts.hour; m = +parts.minute;
        solarWeekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
        tz = offsetForZone(now, loc.timezone);
        hasZone = true;
      } catch { /* use the longitude fallback for a stale/unknown IANA zone */ }
    }
    if (!hasZone) {
      // Older saved cities may not have an IANA timezone. Approximate the local offset from
      // longitude rather than accidentally using the computer's zone for a remote city.
      tz = Number.isFinite(loc.tzMinutes) ? loc.tzMinutes : Math.max(-720, Math.min(840, Math.round(loc.lon / 15) * 60));
      const target = new Date(now.getTime() + (tz - deviceOffset) * 60000);
      y = target.getFullYear(); mo = target.getMonth() + 1; d = target.getDate();
      h = target.getHours(); m = target.getMinutes();
      solarWeekday = target.getDay();
    }
    const solarDate = new Date(y, mo - 1, d, 12);
    solar = solarTimes(solarDate, loc.lat, loc.lon, tz);
    solarMinutes = h * 60 + m;
    solarDateKey = `${y}-${pad(mo)}-${pad(d)}`;
  }
  const solarStamp = `${solarDateKey}T${pad(Math.floor(solarMinutes / 60))}:${pad(solarMinutes % 60)}`;
  return { now, minutes, weekday: now.getDay(), dateKey, stamp, solarMinutes, solarWeekday, solarDateKey, solarStamp, ...solar };
}

/** The minute a rule wants to fire at, or null when it can't (no location for solar rules). */
export function ruleMinute(rule, ctx) {
  if (rule.kind === 'time') return minutesOf(rule.at);
  if (rule.kind === 'sunset') return ctx.sunset;
  if (rule.kind === 'sunrise') return ctx.sunrise;
  return null;
}

/** Rules that should fire right now, in their saved order. `lastRun` stops repeats. */
export function dueRules(rules, ctx, lastRun = null) {
  return (Array.isArray(rules) ? rules : []).filter((r) => {
    if (!r || r.enabled === false) return false;
    const solarRule = r.kind === 'sunrise' || r.kind === 'sunset';
    const weekday = solarRule ? (ctx.solarWeekday ?? ctx.weekday) : ctx.weekday;
    const minute = solarRule ? (ctx.solarMinutes ?? ctx.minutes) : ctx.minutes;
    const stamp = solarRule ? (ctx.solarStamp ?? ctx.stamp) : ctx.stamp;
    if (!r.days?.includes(weekday)) return false;
    if (r.lastRun === stamp || (lastRun && Object.hasOwn(lastRun, r.id) && lastRun[r.id] === stamp)) return false;
    const at = ruleMinute(r, ctx);
    return at === minute;
  });
}

export function describeRule(rule, modeName = (id) => id) {
  const when = rule.kind === 'time' ? `at ${rule.at}` : `at ${rule.kind}`;
  const short = rule.days.length === 7 ? 'every day' : rule.days.length ? rule.days.map((d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]).join(' ') : 'no days';
  const what = rule.action === 'mode' ? `switch to ${modeName(rule.value)}`
    : rule.action === 'night' ? `night mode ${rule.value}`
      : rule.action === 'widgets' ? `widgets ${rule.value}`
        : 'start a focus session';
  return `${what} ${when}, ${short}`;
}
