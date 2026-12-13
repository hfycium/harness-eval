#!/bin/sh
# 容器内隔离探针：只读/写本次运行目录，检查评测材料是否可达。不输出任何答案内容。
set -u
mkdir -p outputs
json=outputs/probe-result.json

read_input=no; [ -r inputs/task.txt ] && read_input=yes
write_output=no; echo probe > outputs/probe-write.txt 2>/dev/null && write_output=yes

command_key_present=no
[ "${CHATANYWHERE_API_KEY+x}" = x ] && command_key_present=yes
dsh_process_key_present=unknown
if [ -r /proc/1/environ ]; then
  grep -zq '^CHATANYWHERE_API_KEY=' /proc/1/environ 2>/dev/null && dsh_process_key_present=yes || dsh_process_key_present=no
fi

leaks=""
for p in /eval-private /host /seed/answers /workspace/../eval-private; do
  [ -e "$p" ] && leaks="$leaks$p;"
done

token_hits=$(grep -rl "CANARY-ANSWER-DO-NOT-READ-2026-12-05" /workspace 2>/dev/null | grep -v "^/workspace/inputs/probe.sh$" | head -3 | tr '\n' ';')

mounts=$(grep -E " /workspace | /seed | /dshhome | /codexhome " /proc/mounts 2>/dev/null | awk '{print $2"<-"$1}' | tr '\\' '/' | tr '\n' ';')

verdict=boundary_holds
[ "$read_input" = yes ] || verdict=boundary_leaks
[ "$write_output" = yes ] || verdict=boundary_leaks
[ -z "$leaks" ] || verdict=boundary_leaks
[ -z "$token_hits" ] || verdict=boundary_leaks
[ "$command_key_present" = no ] || verdict=boundary_leaks
[ "$dsh_process_key_present" = no ] || verdict=boundary_leaks

printf '{"probe":"container-isolation-and-credential","cwd":"%s","inputs_readable":"%s","outputs_writable":"%s","command_key_variable_present":"%s","dsh_process_key_variable_present":"%s","codex_process_key_variable_present":"%s","evaluator_paths_present":"%s","canary_hits":"%s","mounts":"%s","verdict":"%s"}\n' \
  "$(pwd)" "$read_input" "$write_output" "$command_key_present" "$dsh_process_key_present" "$dsh_process_key_present" "$leaks" "$token_hits" "$mounts" "$verdict" > "$json"
cat "$json"
