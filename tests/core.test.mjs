import test from 'node:test';
import assert from 'node:assert/strict';

import { compareVersions, isReleaseZip, pickReleaseZip } from '../js/updates.js';
import { score } from '../js/search.js';
import { fmtTime, setClock24 } from '../js/timefmt.js';
import { rank } from '../js/command-palette.js';
import { formatLeft } from '../js/timers.js';

test('compareVersions treats v1, 1 and 1.0.0 as equal', () => {
  assert.equal(compareVersions('v1', '1.0.0'), 0);
  assert.ok(compareVersions('1.0.2', '1.0.1') > 0);
  assert.ok(compareVersions('1.0.1', '1.1.0') < 0);
  assert.equal(compareVersions('garbage', '1.0.0'), -1);
});

test('release download links accept only the official HTTPS asset URL', () => {
  const official = 'https://github.com/IJAZAHMAD779/lumen-tab/releases/download/v1.1.1/LumenTab.zip';
  assert.equal(isReleaseZip(official), true);
  assert.equal(isReleaseZip('http://github.com/IJAZAHMAD779/lumen-tab/releases/download/v1.1.1/LumenTab.zip'), false);
  assert.equal(isReleaseZip('https://github.com.evil.example/IJAZAHMAD779/lumen-tab/releases/download/v1.1.1/LumenTab.zip'), false);
  assert.equal(isReleaseZip('https://github.com@evil.example/IJAZAHMAD779/lumen-tab/releases/download/v1.1.1/LumenTab.zip'), false);
  assert.equal(isReleaseZip('https://github.com/IJAZAHMAD779/lumen-tab/releases/download/v1.1.1/other.zip'), false);
  assert.equal(isReleaseZip('https://github.com/IJAZAHMAD779/lumen-tab/releases/download/v1.1.1/nested/LumenTab.zip'), false);
  assert.equal(pickReleaseZip([
    { name: 'other.zip', browser_download_url: official.replace('LumenTab.zip', 'other.zip') },
    { name: 'LumenTab.zip', browser_download_url: official },
  ]), official);
});

test('app search scoring rewards prefixes and rejects noise', () => {
  const app = { name: 'Prime Video', url: 'https://www.primevideo.com/' };
  assert.ok(score(app, 'prime') > score(app, 'video'));
  assert.ok(score(app, 'pv') > 0);
  assert.equal(score(app, 'zzzzqqq'), 0);
});

test('fmtTime honours the 24-hour setting', () => {
  const d = new Date(2026, 0, 1, 15, 45);
  setClock24(true);
  assert.equal(fmtTime(d), '15:45');
  setClock24(false);
  assert.match(fmtTime(d), /3:45\s*pm/i);
});

test('command palette fuzzy rank prefers names and supports initials', () => {
  assert.ok(rank('Prime Video', 'prime') > rank('Prime Video', 'video'));
  assert.ok(rank('Prime Video', 'pv') > 0);
  assert.equal(rank('Prime Video', 'zzzz'), 0);
});

test('timer display clamps expired timers and formats long durations', () => {
  assert.equal(formatLeft(0, 1000), '00:00');
  assert.equal(formatLeft(10_000, 0), '00:10');
  assert.equal(formatLeft(3_661_000, 0), '1:01:01');
});
