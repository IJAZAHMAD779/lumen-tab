import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('streaming progress tracking is removed from the UI and extension manifest', () => {
  const manifest = JSON.parse(read('manifest.json'));
  const app = read('js/app.js');
  const html = read('newtab.html');

  assert.equal(manifest.content_scripts, undefined);
  assert.doesNotMatch(app, /WATCH_SERVICES|renderContinue|watchCard|watchShown/);
  assert.doesNotMatch(html, /Keep watching|continueRow|continueScroll/);
  for (const file of ['js/watch-core.js', 'js/watch-prime.js', 'js/watch-netflix.js', 'js/watch-hotstar.js']) {
    assert.equal(existsSync(new URL(`../${file}`, import.meta.url)), false, `${file} should not ship`);
  }
});

test('browser, snippets, and timer controls have themed fields and a custom select', () => {
  const css = read('features.css');
  assert.match(css, /--feature-field-bg/);
  assert.match(css, /color-scheme:\s*dark/);
  assert.match(css, /\.widget \.bw-sel\s*\{[^}]*appearance:\s*none/s);
  assert.match(css, /\.widget \.bw-sel option\s*\{[^}]*background:/s);
});
