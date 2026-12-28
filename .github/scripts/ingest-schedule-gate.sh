#!/usr/bin/env bash
# Skip redundant scheduled ingests: fresh CDN snapshot or another export already running.
set -euo pipefail

CDN="${CDN:-https://raw.githubusercontent.com/BeGood2Me/Robot-Jobs-Board/snapshot-data/snapshot/manifest.json}"
MIN_FRESH_HOURS="${MIN_FRESH_HOURS:-6}"
REPO="${GITHUB_REPOSITORY:?}"
RUN_ID="${GITHUB_RUN_ID:?}"

skip=false
reason=""

if curl -fsSL "$CDN" -o /tmp/manifest.json; then
  AGE_HOURS=$(node -e "const m=require('/tmp/manifest.json'); console.log(((Date.now()-Date.parse(m.generatedAt))/36e5).toFixed(2))")
  echo "Snapshot age: ${AGE_HOURS}h (skip when younger than ${MIN_FRESH_HOURS}h)"
  if node -e "const m=require('/tmp/manifest.json'); process.exit((Date.now()-Date.parse(m.generatedAt))/36e5 < ${MIN_FRESH_HOURS} ? 0 : 1)"; then
    skip=true
    reason="snapshot rebuilt within the last ${MIN_FRESH_HOURS}h"
  fi
else
  echo "CDN manifest unavailable — ingest required"
fi

if [ "$skip" = false ]; then
  OTHER=$(
    gh api "/repos/${REPO}/actions/workflows/ingest.yml/runs?per_page=20" \
      --jq "[.workflow_runs[] | select(.id != ${RUN_ID}) | select(.status==\"in_progress\" or .status==\"queued\" or .status==\"waiting\")] | length"
  )
  if [ "$OTHER" != "0" ]; then
    skip=true
    reason="another ingest-jobs run is already queued or in progress (count=${OTHER})"
  fi
fi

if [ -n "${GITHUB_OUTPUT:-}" ]; then
  echo "skip=${skip}" >> "$GITHUB_OUTPUT"
  echo "reason=${reason}" >> "$GITHUB_OUTPUT"
else
  echo "skip=${skip} reason=${reason}"
fi

if [ "$skip" = true ]; then
  echo "Scheduled ingest skipped: ${reason}"
fi