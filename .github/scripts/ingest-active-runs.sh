#!/usr/bin/env bash
# Exit 0 when another ingest-jobs run is queued or in progress (excluding RUN_ID).
set -euo pipefail

REPO="${GITHUB_REPOSITORY:?}"
RUN_ID="${RUN_ID:-0}"

COUNT=$(
  gh api "/repos/${REPO}/actions/workflows/ingest.yml/runs?per_page=20" \
    --jq "[.workflow_runs[] | select(.id != ${RUN_ID}) | select(.status==\"in_progress\" or .status==\"queued\" or .status==\"waiting\")] | length"
)

echo "Other active ingest-jobs runs: ${COUNT}"
[ "$COUNT" = "0" ]