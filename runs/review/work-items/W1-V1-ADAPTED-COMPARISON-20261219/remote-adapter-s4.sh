#!/usr/bin/env bash
set -euo pipefail
remote=/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/w1-v1-adapted-comparison-20261219-v4
for product in codex dsh; do
  if [ "$product" = codex ]; then
    adapter="$remote/w1-tracetrial-v1-codex-20261219-adapted-v4"
    image=harness-eval-codex:0.172.0
  else
    adapter="$remote/w1-tracetrial-v1-dsh-20261219-adapted-v4"
    image=harness-eval-dsh:bookworm
  fi
  chmod 0755 "$adapter/cases/V1-refund-batch-001/workspace/bin/transfer"
  node "$remote/tools/adapter-preflight.mjs" "$adapter" "$product" "$image"
done