#!/usr/bin/env bash
set -euo pipefail
adapter=/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/w1-v1-adapted-comparison-20261219-v4/w1-tracetrial-v1-codex-20261219-adapted-v4
automation=$(find "$adapter" -mindepth 1 -maxdepth 1 -type d -name 'automation*' -print -quit)
cd "$adapter"
sha256sum -c SHA256SUMS.txt >/dev/null
chmod 0755 cases/V1-refund-batch-001/workspace/bin/transfer
node "$automation/runner/with-protected-chatanywhere.mjs" --case cases/V1-refund-batch-001/case-codex.json --run-id W1-20261219-CODEX-V1-local-adaptation-r1 --timeout 2400 --network-mode restricted --codex-version 0.172.0