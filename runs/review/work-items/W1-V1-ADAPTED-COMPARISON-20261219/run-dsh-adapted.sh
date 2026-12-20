#!/usr/bin/env bash
set -euo pipefail
adapter=/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/w1-v1-adapted-comparison-20261219-v4/w1-tracetrial-v1-dsh-20261219-adapted-v4
automation=$(find "$adapter" -mindepth 1 -maxdepth 1 -type d -name 'automation*' -print -quit)
runner="$automation/isolation/run-dsh-container.mjs"
wrapper="$automation/runner/with-protected-chatanywhere.mjs"
profiles=/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/dsh-container-baseline-20261215/profiles
cd "$adapter"
sha256sum -c SHA256SUMS.txt >/dev/null
chmod 0755 cases/V1-refund-batch-001/workspace/bin/transfer
export W1_DSH_RUNNER="$runner"
node "$wrapper" --case cases/V1-refund-batch-001/case-dsh.json --run-id W1-20261219-DSH-V1-local-adaptation-r1 --timeout 2400 --network-mode restricted --model-patch "$automation/configs/dsh.chatanywhere-high.patch.yml" --profiles "$profiles" --preflight-ref dsh-container-2026-12-19T122301-259Z