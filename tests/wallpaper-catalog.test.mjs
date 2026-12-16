import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { BUILTINS, BUILTIN_WALLPAPER_IDS } from '../js/wallpaper-catalog.js';

const NEW_WALLPAPER_IDS = [
  'aurora', 'alpenglow', 'redwood', 'canyon', 'coast',
  'sakura', 'lavender', 'fjord', 'winter', 'solstice',
];
const file = (path) => new URL(`../${path}`, import.meta.url);

test('catalog exposes ten additional depth wallpapers alongside the original four', () => {
  assert.equal(BUILTIN_WALLPAPER_IDS.length, 14);
  assert.equal(NEW_WALLPAPER_IDS.length, 10);
  assert.deepEqual(BUILTIN_WALLPAPER_IDS.slice(0, 4), ['dusk', 'glen', 'mist', 'builtin']);
  assert.deepEqual(BUILTIN_WALLPAPER_IDS.slice(4), NEW_WALLPAPER_IDS);
  assert.equal(new Set(BUILTIN_WALLPAPER_IDS).size, BUILTIN_WALLPAPER_IDS.length);

  for (const id of BUILTIN_WALLPAPER_IDS) {
    const scene = BUILTINS[id];
    assert.ok(scene, `missing catalog record for ${id}`);
    assert.ok(scene.name, `${id} needs a display name`);
    assert.ok(scene.bg && scene.fg && scene.thumb, `${id} needs background, foreground, and thumbnail files`);
    for (const key of ['bg', 'fg', 'thumb']) {
      assert.ok(existsSync(file(scene[key])), `${id}.${key} is missing: ${scene[key]}`);
    }
  }
});

test('each new scene ships valid JPEG previews and WebP depth layers with tuned clock placement', () => {
  for (const id of NEW_WALLPAPER_IDS) {
    const scene = BUILTINS[id];
    const bg = readFileSync(file(scene.bg));
    const thumb = readFileSync(file(scene.thumb));
    const fg = readFileSync(file(scene.fg));

    assert.deepEqual([...bg.subarray(0, 3)], [0xff, 0xd8, 0xff], `${id} background should be JPEG`);
    assert.deepEqual([...thumb.subarray(0, 3)], [0xff, 0xd8, 0xff], `${id} thumbnail should be JPEG`);
    assert.equal(fg.subarray(0, 4).toString('ascii'), 'RIFF', `${id} foreground should be WebP`);
    assert.equal(fg.subarray(8, 12).toString('ascii'), 'WEBP', `${id} foreground should be WebP`);
    assert.ok(scene.clockTop >= 0 && scene.clockTop <= 40, `${id} clock position is out of range`);
    assert.ok(scene.clockFade >= 0 && scene.clockFade <= 100, `${id} clock fade is out of range`);
  }
});

test('chooser renders the shared built-in catalog and README previews all ten additions', () => {
  const app = readFileSync(file('js/app.js'), 'utf8');
  const readme = readFileSync(file('README.md'), 'utf8');
  assert.match(app, /import \{ BUILTINS, BUILTIN_WALLPAPER_IDS \} from '\.\/wallpaper-catalog\.js'/);
  assert.match(app, /BUILTIN_WALLPAPER_IDS\.map\(\(id\) => \(\{ id, name: BUILTINS\[id\]\.name, thumb: BUILTINS\[id\]\.thumb \}\)\)/);
  for (const id of NEW_WALLPAPER_IDS) {
    assert.match(readme, new RegExp(`wallpaper-${id}-thumb\\.jpg`), `${id} thumbnail should be documented`);
  }
});
