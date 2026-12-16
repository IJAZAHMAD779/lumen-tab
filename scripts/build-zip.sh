#!/usr/bin/env bash
# Build the installable LumenTab.zip from this checkout.
#
# The archive has NO top-level folder: manifest.json sits at the root, which is what
# "Load unpacked" and the in-app updater expect. Only runtime files and legal notices
# are included; git metadata, dev tooling and other archives are left out.
#
# Usage: bash scripts/build-zip.sh [output.zip]
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

OUT="${1:-LumenTab.zip}"

# Everything the extension needs at runtime, plus documentation and legal notices.
FILES=(
  manifest.json
  newtab.html engine.html focus.html
  styles.css engine.css features.css
  README.md LICENSE THIRD_PARTY_NOTICES.md
  js assets vendor/ort
)

for f in "${FILES[@]}"; do
  if [ ! -e "$f" ]; then echo "missing: $f" >&2; exit 1; fi
done

python3 - "$OUT" "${FILES[@]}" <<'PY'
import sys, zipfile
from pathlib import Path

out, paths = sys.argv[1], sys.argv[2:]
files = []
for p in paths:
    p = Path(p)
    files.extend(sorted(p.rglob('*')) if p.is_dir() else [p])
# Drop junk, other archives, and anything that is not a regular file.
files = sorted(
    {f for f in files if f.is_file() and f.name != '.DS_Store' and f.suffix.lower() != '.zip'},
    key=lambda f: f.as_posix(),
)

# Fixed timestamps keep builds byte-for-byte reproducible.
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for f in files:
        info = zipfile.ZipInfo(f.as_posix(), date_time=(1980, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        z.writestr(info, f.read_bytes())
print(f'{out}: {len(files)} files')
PY

# Verify the archive is readable, valid, and installable as an unpacked extension.
python3 - "$OUT" <<'PY'
import json, sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
    bad = z.testzip()
    if bad:
        raise SystemExit(f'corrupt entry: {bad}')
    names = z.namelist()
    if 'manifest.json' not in names:
        raise SystemExit('manifest.json is missing from the archive root')
    m = json.loads(z.read('manifest.json'))
    print(f"manifest: {m['name']} {m['version']}")
PY

echo "OK — $(du -h "$OUT" | cut -f1), ready to load unpacked or publish as a release asset."
