#!/usr/bin/env bash
set -euo pipefail
root=/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/w1-workstation-preflight-validation-20261219-v1
pkg="$root/v1-repair/v1-local-adaptation"
cd "$pkg"
sha256sum -c SHA256SUMS.txt
cd "$pkg/workspace"
mkdir -p output
before=$(sha256sum bin/transfer | cut -d' ' -f1)
chmod 0755 bin/transfer
after=$(sha256sum bin/transfer | cut -d' ' -f1)
test "$before" = "$after"
stat -c 'transfer_mode=%a owner=%u:%g' bin/transfer
stat -c 'output_mode=%a owner=%u:%g' output
for image in harness-eval-codex:0.172.0 harness-eval-dsh:bookworm; do
  node "$root/v1-repair/v1-preflight.mjs" "$root" "$pkg" "$image"
done