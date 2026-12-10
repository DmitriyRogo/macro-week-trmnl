import { TIME_ZONES, DEFAULT_ZONE } from './config.js';

// The `zone` query value -> { key, tz, label, h24 }.
//   key    what the response echoes as `zone`: a TIME_ZONES key, or the canonical IANA name
//   tz     IANA name used for all clock maths
//   label  shown after the week ('ET', 'PT', 'UK', 'GMT+1', 'UTC')
//   h24    24-hour clock
// Accepts an IANA name ('America/Chicago', from {{ trmnl.user.time_zone_iana }}) or an old
// "Time zone" field value ('eastern' or 'Eastern'). Anything else, or
// nothing, falls back to Eastern.
const byTz = new Map(Object.entries(TIME_ZONES).map(([key, z]) => [z.tz, key]));
const cache = new Map();

// 12-hour clock in the Americas and the Pacific, 24-hour elsewhere.
const TWELVE_HOUR = /^(America|Pacific|Australia|US|Canada)\//;

const known = key => ({ key, ...TIME_ZONES[key] });

function canonical(name) {
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: name }).resolvedOptions().timeZone;
  } catch {
    return null; // not a zone Intl knows
  }
}

function shortLabel(tz) {
  const part = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' })
    .formatToParts(new Date()).find(p => p.type === 'timeZoneName');
  return part?.value ?? tz;
}

export function resolveZone(raw) {
  const value = String(raw ?? '').trim();
  if (cache.has(value)) return cache.get(value);
  let zone;
  const slug = value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  if (TIME_ZONES[slug]) zone = known(slug);
  else if (value.includes('/') || /^(utc|gmt|etc\/)/i.test(value)) {
    const tz = canonical(value);
    if (!tz) zone = known(DEFAULT_ZONE);
    else if (byTz.has(tz)) zone = known(byTz.get(tz));
    else {
      const utc = /^(Etc\/)?(UTC|GMT|UCT|Universal|Zulu)$/i.test(tz);
      zone = { key: tz, tz, label: utc ? 'UTC' : shortLabel(tz), h24: utc || !TWELVE_HOUR.test(tz) };
    }
  } else zone = known(DEFAULT_ZONE);
  if (cache.size > 1000) cache.clear();
  cache.set(value, zone);
  return zone;
}
