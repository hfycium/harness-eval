set -eu

root=/home/cvm-204/HarnessEval-Execution/results/CE-GOAL-REVISION-001-20261216-02/preflight
network=w1-goalrev-s4-internal-20261216-02
image=harnessbench/codex:0.145.0-litellm-1.93.0-69a1a8e87caa

test ! -e "$root"
docker network inspect "$network" >/dev/null 2>&1 && { echo "network already exists: $network"; exit 2; } || true
mkdir -p "$root/workspace/inputs" "$root/workspace/outputs" "$root/codexhome"
printf 'synthetic-only\n' > "$root/workspace/inputs/probe.txt"
docker network create --internal "$network" >/dev/null
cleanup() { docker network rm "$network" >/dev/null 2>&1 || true; }
trap cleanup EXIT

echo "image=$(docker image inspect "$image" --format '{{.Id}}')"
echo "docker_context=$(docker context show)"
echo "codex_version=$(docker run --rm --network none --entrypoint codex "$image" --version)"
docker run --rm --network "$network" \
  --mount "type=bind,src=$root/workspace,dst=/workspace" \
  --mount "type=bind,src=$root/codexhome,dst=/codexhome" \
  -e CODEX_HOME=/codexhome -w /workspace --entrypoint /bin/sh "$image" \
  -c 'set -eu; test -f /workspace/inputs/probe.txt; test -d /codexhome; printf "preflight-write\n" > /workspace/outputs/probe.txt; test -s /workspace/outputs/probe.txt; codex exec --dangerously-bypass-approvals-and-sandbox --help >/tmp/codex-help.txt; grep -F -- "--dangerously-bypass-approvals-and-sandbox" /tmp/codex-help.txt >/dev/null; echo "mount-and-cli-probe=passed"; find /workspace -type f -print; echo "codexhome_entries=$(find /codexhome -mindepth 1 -maxdepth 1 | wc -l)"'

echo "internal_network_mode=verified"
echo "model_calls=0"
