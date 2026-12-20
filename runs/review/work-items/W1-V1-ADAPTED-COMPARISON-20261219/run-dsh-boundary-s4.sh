#!/usr/bin/env bash
set -euo pipefail
adapter=/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/w1-v1-adapted-comparison-20261219-v4/w1-tracetrial-v1-dsh-20261219-adapted-v4
automation=$(find "$adapter" -mindepth 1 -maxdepth 1 -type d -name 'automation*' -print -quit)
runner="$automation/isolation/run-dsh-container.mjs"
wrapper="$automation/runner/with-protected-chatanywhere.mjs"
profiles=/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/dsh-container-baseline-20261215/profiles
cd "$adapter"
export W1_DSH_RUNNER="$runner"
node "$wrapper" --preflight --network-mode restricted --model-patch "$automation/configs/dsh.chatanywhere-high.patch.yml" --profiles "$profiles" --timeout 300