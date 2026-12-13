import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveZone } from '../src/zones.js';
import { buildWeek } from '../src/build.js';

test('IANA zones from the TRMNL account', () => {
  assert.deepEqual(resolveZone('America/Los_Angeles'), { key: 'pacific', tz: 'America/Los_Angeles', label: 'PT' });
  assert.equal(resolveZone('America/New_York').key, 'eastern');
  assert.equal(resolveZone('Europe/London').label, 'UK');
  assert.equal(resolveZone('Europe/London').h24, true);
  const berlin = resolveZone('Europe/Berlin');
  assert.equal(berlin.key, 'Europe/Berlin');
  assert.equal(berlin.h24, true);
  assert.match(berlin.label, /^(GMT\+[12]|CES?T)$/);
  const toronto = resolveZone('America/Toronto');
  assert.equal(toronto.h24, false);
  assert.match(toronto.label, /^E[SD]T$/);
  assert.deepEqual(resolveZone('Etc/UTC'), { key: 'UTC', tz: 'UTC', label: 'UTC', h24: true });
  assert.equal(resolveZone('UTC').label, 'UTC');
});

test('old "Time zone" field values still work; anything else is Eastern', () => {
  assert.equal(resolveZone('central').tz, 'America/Chicago');
  assert.equal(resolveZone('Hawaii').tz, 'Pacific/Honolulu');
  for (const bad of ['', null, undefined, 'nowhere', 'Mars/Olympus_Mons', '../etc']) assert.equal(resolveZone(bad).key, 'eastern', String(bad));
});

test('times convert to any IANA zone', () => {
  const fred = [{ release_id: 53, date: '2026-10-29' }]; // GDP, 8:30 ET
  const at = zone => buildWeek({ fred, earnings: [], today: '2026-10-28', now: '1200', zone });
  assert.equal(at('America/Chicago').days[3].events[0].time, '7:30');
  assert.equal(at('America/Chicago').zone, 'central');
  assert.equal(at('Europe/Berlin').days[3].events[0].time, '13:30'); // CET from Oct 25, US still EDT
  assert.equal(at('Europe/Berlin').zone, 'Europe/Berlin');
  assert.equal(at('Asia/Tokyo').days[3].events[0].time, '21:30');
  assert.equal(at('Etc/UTC').days[3].events[0].time, '12:30');
});
