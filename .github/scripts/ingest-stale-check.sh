#!/usr/bin/env bash
# Exit 0 when the public snapshot is older than STALE_HOURS (dispatch ingest needed).
set -euo pipefail

CDN="${CDN:-https://raw.githubusercontent.com/BeGood2Me/Robot-Jobs-Board/snapshot-data/snapshot/manifest.json}"
STALE_HOURS="${STALE_HOURS:-22}"

if ! curl -fsSL "$CDN" -o /tmp/manifest.json; then
  echo "Manifest fetch failed — treating as stale"
  exit 0
fi

node -e "
const m = require('/tmp/manifest.json');
const ageH = (Date.now() - Date.parse(m.generatedAt)) / 36e5;
console.log('Snapshot age: ' + ageH.toFixed(2) + 'h (stale when > ${STALE_HOURS}h)');
process.exit(ageH > ${STALE_HOURS} ? 0 : 1);
"