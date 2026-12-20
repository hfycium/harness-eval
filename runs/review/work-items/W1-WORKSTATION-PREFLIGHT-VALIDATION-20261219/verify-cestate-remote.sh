#!/usr/bin/env bash
set -euo pipefail
ROOT=/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/w1-workstation-preflight-validation-20261219-v1
ADAPTER="$ROOT/cestate-adapter/w1-dsh-cestate-20261219-v2"
EVIDENCE="$ROOT/evidence"
mkdir -p "$EVIDENCE"
{
  printf 'adapter=%s\n' "$ADAPTER"
  printf '\n-- package hashes --\n'
  cd "$ADAPTER"
  sha256sum -c SHA256SUMS.txt
  printf '\n-- runner syntax --\n'
  node --check 'automation开发/isolation/run-dsh-container.mjs'
  printf 'runner_syntax=passed\n'
  printf '\n-- snapshot-store test --\n'
  node --test 'automation开发/isolation/turn-snapshot-store.test.mjs'
} > "$EVIDENCE/cestate-remote-validation.log" 2>&1
sha256sum "$EVIDENCE/cestate-remote-validation.log" > "$EVIDENCE/cestate-remote-validation.log.sha256"
cat "$EVIDENCE/cestate-remote-validation.log"
