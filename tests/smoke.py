#!/usr/bin/env python3
"""Verify an extracted LumenTab.zip is a complete, loadable Chrome extension.

Usage: python3 tests/smoke.py [path-to-extracted-archive]
Runs against the checkout by default. Deliberately dependency-free.
"""
import json
import pathlib
import re
import sys

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.').resolve()
errors = []


def need(cond, message):
    if not cond:
        errors.append(message)


manifest_path = root / 'manifest.json'
need(manifest_path.is_file(), 'manifest.json is missing from the archive root')
if not manifest_path.is_file():
    print('\n'.join(errors))
    sys.exit(1)

manifest = json.loads(manifest_path.read_text())
need(manifest.get('manifest_version') == 3, 'not a Manifest V3 extension')
need(bool(re.fullmatch(r'\d+(\.\d+){0,3}', manifest.get('version', ''))), 'invalid version')
need(manifest.get('background', {}).get('type') == 'module', 'service worker must be an ES module')
need({'alarms', 'notifications', 'contextMenus'} <= set(manifest.get('permissions', [])), 'feature permissions are missing')
need({'tabs', 'sessions', 'bookmarks'} <= set(manifest.get('optional_permissions', [])), 'browser-widget permissions must remain optional')

for f in ['newtab.html', 'engine.html', 'focus.html', 'styles.css', 'engine.css',
          'features.css', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'README.md']:
    need((root / f).is_file(), f'missing runtime file: {f}')

# Legacy helper paths are inert so an update from an older build overwrites old code.
for f in ['js/updater.js', 'js/unzip.js']:
    helper = root / f
    need(helper.is_file(), f'missing compatibility placeholder: {f}')
    if helper.is_file():
        code = re.sub(r'/\*[\s\S]*?\*/|//[^\n]*', '', helper.read_text()).strip()
        need(not code, f'legacy updater helper must be comment-only: {f}')

for entry in manifest.get('content_scripts', []):
    for f in entry.get('js', []):
        need((root / f).is_file(), f'content script missing: {f}')
need((root / manifest['background']['service_worker']).is_file(), 'service worker missing')

# Every local HTML reference and every relative JS import must resolve inside the archive.
for html in root.glob('*.html'):
    for ref in re.findall(r'(?:src|href)="([^"]+)"', html.read_text()):
        if ref.startswith(('http:', 'https:', 'chrome', '#', 'data:')):
            continue
        need((root / ref.split('#')[0]).is_file(), f'{html.name} references missing {ref}')

for js in (root / 'js').glob('*.js'):
    for spec in re.findall(r"from\s+['\"](\.[^'\"]+)['\"]", js.read_text()):
        need((js.parent / spec).is_file(), f'{js.name} imports missing {spec}')

# Exclusion checks only make sense for a built archive, not a dev checkout.
checkout = (root / '.git').exists()
if not checkout:
    need(not any(root.rglob('*.zip')), 'a nested zip was packaged')
    need(not (root / '.git').exists(), '.git was packaged')
    need(not (root / 'tests').exists(), 'dev tests were packaged')
    need(not (root / 'package.json').exists(), 'dev package.json was packaged')

if errors:
    for e in errors:
        print('FAIL:', e)
    sys.exit(1)
print(f"OK — {manifest['name']} {manifest['version']}: archive is complete and references resolve")
