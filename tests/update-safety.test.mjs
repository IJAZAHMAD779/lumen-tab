import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const executableCode = (source) => source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '').trim();

test('legacy self-updater and ZIP helper are inert compatibility placeholders', () => {
  for (const path of ['js/updater.js', 'js/unzip.js']) {
    assert.equal(executableCode(read(path)), '', `${path} should contain comments only`);
  }
  const app = read('js/app.js');
  assert.doesNotMatch(app, /from ['"]\.\/updater\.js|from ['"]\.\/unzip\.js|showDirectoryPicker|createWritable|installUpdate|canUpdateInPlace|chrome\.runtime\.reload/);
  assert.match(app, /data-k="dl"/);
});

test('update notices are manual and limited to the official HTTPS release ZIP', () => {
  const updates = read('js/updates.js');
  const readme = read('README.md');
  assert.match(updates, /url\.origin === 'https:\/\/github\.com'/);
  assert.match(updates, /parts\[1\] === 'ijazahmad779' && parts\[2\] === 'lumen-tab'/);
  assert.match(readme, /Updates are deliberately manual/);
  assert.doesNotMatch(readme, /File System Access API to write|Update now/);
});
