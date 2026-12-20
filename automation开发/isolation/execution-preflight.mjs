import {createHash} from 'node:crypto';
import path from 'node:path';

const safeRel = value => typeof value === 'string'
  && value.length > 0
  && !path.posix.isAbsolute(value)
  && !value.includes('\\')
  && !value.includes('\0')
  && path.posix.normalize(value) === value
  && value !== '.'
  && value.split('/').every(part => part && part !== '..');

function requireArray(value, name) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new TypeError(`${name}_must_be_array`);
  return value;
}

export function normalizeExecutionContract(contract, {productCommand, productHome} = {}) {
  const input = contract ?? {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('execution_contract_must_be_object');
  if (input.version !== undefined && input.version !== 'execution-contract-v1') throw new TypeError('unsupported_execution_contract_version');
  const workingDirectory = input.working_directory ?? '/workspace';
  if (!path.posix.isAbsolute(workingDirectory) || workingDirectory.includes('..')) throw new TypeError('working_directory_must_be_safe_absolute_path');

  const directories = requireArray(input.directories, 'directories').map((item, index) => {
    if (!item || typeof item !== 'object' || !safeRel(item.path)) throw new TypeError(`directories_${index}_invalid_path`);
    for (const key of ['readable', 'writable', 'create_if_missing']) if (item[key] !== undefined && typeof item[key] !== 'boolean') throw new TypeError(`directories_${index}_${key}_must_be_boolean`);
    return {path: item.path, readable: Boolean(item.readable), writable: Boolean(item.writable), create_if_missing: Boolean(item.create_if_missing)};
  });
  const files = requireArray(input.files, 'files').map((item, index) => {
    if (!item || typeof item !== 'object' || !safeRel(item.path)) throw new TypeError(`files_${index}_invalid_path`);
    if (item.type !== undefined && item.type !== 'file') throw new TypeError(`files_${index}_type_must_be_file`);
    for (const key of ['readable', 'writable', 'executable']) if (item[key] !== undefined && typeof item[key] !== 'boolean') throw new TypeError(`files_${index}_${key}_must_be_boolean`);
    return {
      path: item.path,
      readable: Boolean(item.readable),
      writable: Boolean(item.writable),
      executable: Boolean(item.executable),
    };
  });
  const interpreters = requireArray(input.interpreters, 'interpreters').map((item, index) => {
    if (!item || typeof item.command !== 'string' || !/^[A-Za-z0-9_.+-]+$/.test(item.command)) throw new TypeError(`interpreters_${index}_invalid_command`);
    const versionArgs = item.version_args ?? ['--version'];
    if (!Array.isArray(versionArgs) || versionArgs.some(arg => typeof arg !== 'string')) throw new TypeError(`interpreters_${index}_invalid_version_args`);
    return {command: item.command, version_args: versionArgs};
  });
  const tools = requireArray(input.tools, 'tools').map((item, index) => {
    if (!item || typeof item.name !== 'string' || !/^[A-Za-z0-9_.+-]+$/.test(item.name)) throw new TypeError(`tools_${index}_invalid_name`);
    return {name: item.name};
  });
  const mounts = requireArray(input.mounts, 'mounts').map((item, index) => {
    if (!item || typeof item.target !== 'string' || !path.posix.isAbsolute(item.target) || item.target.includes('..')) throw new TypeError(`mounts_${index}_invalid_target`);
    if (typeof item.read_only !== 'boolean') throw new TypeError(`mounts_${index}_read_only_required`);
    return {target: item.target, read_only: item.read_only};
  });
  const probes = requireArray(input.probes, 'probes').map((item, index) => {
    if (!item || typeof item.id !== 'string' || !/^[A-Za-z0-9_.-]+$/.test(item.id)) throw new TypeError(`probes_${index}_invalid_id`);
    if (!Array.isArray(item.argv) || item.argv.length === 0 || item.argv.some(arg => typeof arg !== 'string')) throw new TypeError(`probes_${index}_argv_required`);
    const expectedExitCodes = item.expected_exit_codes ?? [0];
    if (!Array.isArray(expectedExitCodes) || expectedExitCodes.length === 0 || expectedExitCodes.some(code => !Number.isInteger(code))) throw new TypeError(`probes_${index}_invalid_expected_exit_codes`);
    return {id: item.id, argv: item.argv, expected_exit_codes: expectedExitCodes};
  });
  let productVisibleFiles = null;
  if (input.product_visible_files !== undefined) {
    const inventory = input.product_visible_files;
    if (!inventory || typeof inventory !== 'object' || Array.isArray(inventory)) throw new TypeError('product_visible_files_must_be_object');
    if (inventory.mode !== 'exact') throw new TypeError('product_visible_files_mode_must_be_exact');
    const expected = requireArray(inventory.expected_files, 'product_visible_expected_files').map((item, index) => {
      if (!item || typeof item !== 'object' || !safeRel(item.path)) throw new TypeError(`product_visible_expected_files_${index}_invalid_path`);
      if (typeof item.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(item.sha256)) throw new TypeError(`product_visible_expected_files_${index}_invalid_sha256`);
      return {path: item.path, sha256: item.sha256.toLowerCase()};
    });
    if (!expected.length || new Set(expected.map(item => item.path)).size !== expected.length) throw new TypeError('product_visible_expected_files_must_be_nonempty_unique');
    const forbidden = requireArray(inventory.forbidden_files, 'product_visible_forbidden_files').map((item, index) => {
      if (!item || typeof item !== 'object' || !safeRel(item.path)) throw new TypeError(`product_visible_forbidden_files_${index}_invalid_path`);
      if (typeof item.reason !== 'string' || !item.reason.trim()) throw new TypeError(`product_visible_forbidden_files_${index}_reason_required`);
      return {path: item.path, reason: item.reason.trim()};
    });
    if (new Set(forbidden.map(item => item.path)).size !== forbidden.length) throw new TypeError('product_visible_forbidden_files_must_be_unique');
    productVisibleFiles = {mode: 'exact', expected_files: expected, forbidden_files: forbidden};
  }
  const notApplicable = requireArray(input.not_applicable, 'not_applicable').map((item, index) => {
    if (!item || typeof item.id !== 'string' || !/^[A-Za-z0-9_.-]+$/.test(item.id)) throw new TypeError(`not_applicable_${index}_invalid_id`);
    if (typeof item.reason !== 'string' || !item.reason.trim()) throw new TypeError(`not_applicable_${index}_reason_required`);
    return {id: item.id, status: 'not_applicable', reason: item.reason.trim()};
  });
  return {
    version: 'execution-contract-v1',
    working_directory: workingDirectory,
    product_command: productCommand,
    product_home: productHome,
    directories,
    files,
    interpreters,
    tools,
    mounts,
    probes,
    ...(productVisibleFiles ? {product_visible_files: productVisibleFiles} : {}),
    not_applicable: notApplicable,
  };
}

const shq = value => `'${String(value).replaceAll("'", "'\\''")}'`;

export function buildExecutionPreflightCommand(contract) {
  const c = contract;
  const lines = [
    '{',
    '  __hb_errors=""',
    '  __hb_checks=""',
    '  __hb_add_check() { __hb_checks="${__hb_checks}${__hb_checks:+; }$1"; }',
    '  __hb_fail() { __hb_errors="${__hb_errors}${__hb_errors:+; }$1"; }',
    '  __hb_cwd=$(pwd -P)',
    `  if [ "$__hb_cwd" != ${shq(c.working_directory)} ]; then __hb_fail "cwd_mismatch:expected=${c.working_directory}:actual=$__hb_cwd"; else __hb_add_check "cwd=$__hb_cwd"; fi`,
    '  __hb_uid=$(id -u 2>/dev/null || printf unknown)',
    '  __hb_gid=$(id -g 2>/dev/null || printf unknown)',
    '  __hb_add_check "runtime_uid=$__hb_uid:gid=$__hb_gid"',
    '  if ! command -v stat >/dev/null 2>&1; then __hb_fail "required_tool_missing:stat"; fi',
  ];
  for (const dir of c.directories) {
    const p = path.posix.join('/workspace', dir.path);
    lines.push('  __hb_safe_dir=yes');
    lines.push(`  __hb_resolved=$(realpath -m ${shq(p)} 2>/dev/null || printf unavailable); case "$__hb_resolved" in /workspace/*) :;; *) __hb_fail "directory_path_escapes_workspace:${dir.path}"; __hb_safe_dir=no;; esac`);
    lines.push(`  if [ -L ${shq(p)} ]; then __hb_fail "directory_symlink_not_allowed:${dir.path}"; __hb_safe_dir=no; fi`);
    lines.push('  if [ "$__hb_safe_dir" = yes ]; then');
    if (dir.create_if_missing) lines.push(`    if [ ! -d ${shq(p)} ]; then if mkdir -p ${shq(p)} 2>/dev/null; then __hb_add_check "directory_created_for_contract:${dir.path}"; else __hb_fail "directory_cannot_be_created:${dir.path}"; fi; fi`);
    lines.push(`    if [ ! -d ${shq(p)} ]; then __hb_fail "directory_missing:${dir.path}"; else __hb_add_check "directory_present:${dir.path}"; fi`);
    lines.push(`    if [ -d ${shq(p)} ]; then __hb_dir_mode=$(stat -c '%a' ${shq(p)} 2>/dev/null || printf unavailable); __hb_add_check "directory:${dir.path}:mode=$__hb_dir_mode"; fi`);
    if (dir.readable) lines.push(`    if [ ! -r ${shq(p)} ]; then __hb_fail "directory_not_readable:${dir.path}"; fi`);
    if (dir.writable) {
      lines.push(`    if [ ! -w ${shq(p)} ]; then __hb_fail "directory_not_writable:${dir.path}"; else __hb_probe=${shq(p)}/.harness-eval-preflight-$$; if ( (umask 077; : > "$__hb_probe") ) 2>/dev/null; then if rm -f "$__hb_probe"; then __hb_add_check "directory_write_probe:${dir.path}:passed"; else __hb_fail "directory_write_probe_cleanup_failed:${dir.path}"; fi; else __hb_fail "directory_write_probe:${dir.path}"; fi; fi`);
    }
    lines.push('  fi');
  }
  for (const file of c.files) {
    const p = path.posix.join('/workspace', file.path);
    lines.push('  __hb_safe_file=yes');
    lines.push(`  __hb_resolved=$(realpath -m ${shq(p)} 2>/dev/null || printf unavailable); case "$__hb_resolved" in /workspace/*) :;; *) __hb_fail "file_path_escapes_workspace:${file.path}"; __hb_safe_file=no;; esac`);
    lines.push(`  if [ -L ${shq(p)} ]; then __hb_fail "required_file_symlink_not_allowed:${file.path}"; __hb_safe_file=no; fi`);
    lines.push(`  if [ ! -f ${shq(p)} ]; then __hb_fail "required_regular_file_missing_or_wrong_type:${file.path}"; __hb_safe_file=no; fi`);
    lines.push('  if [ "$__hb_safe_file" = yes ]; then');
    lines.push(`    __hb_mode=$(stat -c '%a' ${shq(p)} 2>/dev/null || printf unavailable); __hb_add_check "file:${file.path}:mode=$__hb_mode"`);
    if (file.readable) lines.push(`    if [ ! -r ${shq(p)} ]; then __hb_fail "file_not_readable:${file.path}"; fi`);
    if (file.writable) lines.push(`    if [ ! -w ${shq(p)} ]; then __hb_fail "file_not_writable:${file.path}"; fi`);
    if (file.executable) lines.push(`    if [ ! -x ${shq(p)} ]; then __hb_fail "file_not_executable:${file.path}:check_source_mode_and_copy_chain"; else __hb_add_check "file_executable:${file.path}"; fi`);
    lines.push('  fi');
  }
  if (c.product_visible_files) {
    lines.push('  if ! command -v find >/dev/null 2>&1; then __hb_fail "product_visible_inventory_tool_missing:find"; fi');
    lines.push('  if ! command -v sha256sum >/dev/null 2>&1; then __hb_fail "product_visible_inventory_tool_missing:sha256sum"; fi');
    const expectedPaths = c.product_visible_files.expected_files.map(item => item.path).sort((a, b) => a.localeCompare(b));
    const expectedLiteral = expectedPaths.map(shq).join(' ');
    lines.push(`  __hb_visible_actual=$(find /workspace \\( -type f -o -type l \\) -printf '%P\\n' 2>/dev/null | LC_ALL=C sort || printf unavailable)`);
    lines.push(`  __hb_visible_expected=$(printf '%s\\n' ${expectedLiteral} | LC_ALL=C sort)`);
    lines.push('  if [ "$__hb_visible_actual" != "$__hb_visible_expected" ]; then __hb_fail "product_visible_inventory_mismatch:expected=$__hb_visible_expected:actual=$__hb_visible_actual"; else __hb_add_check "product_visible_inventory_exact:$__hb_visible_expected"; fi');
    for (const file of c.product_visible_files.expected_files) {
      const p = path.posix.join('/workspace', file.path);
      lines.push(`  if [ -f ${shq(p)} ]; then __hb_visible_hash=$(sha256sum ${shq(p)} | awk '{print $1}'); if [ "$__hb_visible_hash" != ${shq(file.sha256)} ]; then __hb_fail "product_visible_file_hash_mismatch:${file.path}:expected=${file.sha256}:actual=$__hb_visible_hash"; else __hb_add_check "product_visible_file_hash:${file.path}:${file.sha256}"; fi; else __hb_fail "product_visible_file_missing:${file.path}"; fi`);
    }
    for (const file of c.product_visible_files.forbidden_files) {
      const p = path.posix.join('/workspace', file.path);
      lines.push(`  if [ -e ${shq(p)} ] || [ -L ${shq(p)} ]; then __hb_fail "future_or_forbidden_file_exposed:${file.path}"; else __hb_add_check "forbidden_file_absent:${file.path}"; fi`);
    }
  }
  for (const item of c.mounts) {
    lines.push(`  __hb_mount_actual=$(awk -v p=${shq(item.target)} '$5==p {print $6; exit}' /proc/self/mountinfo 2>/dev/null || printf unavailable)`);
    const modeTest = item.read_only
      ? `awk -v p=${shq(item.target)} '$5==p {split($6,a,","); for(i in a) if(a[i]=="ro") found=1} END {exit !found}' /proc/self/mountinfo`
      : `awk -v p=${shq(item.target)} '$5==p {split($6,a,","); for(i in a) if(a[i]=="rw") found=1} END {exit !found}' /proc/self/mountinfo`;
    lines.push(`  if ! ${modeTest}; then __hb_fail "mount_contract_mismatch:${item.target}:expected_${item.read_only ? 'read_only' : 'read_write'}:actual=$__hb_mount_actual"; else __hb_add_check "mount:${item.target}:actual=$__hb_mount_actual:expected_${item.read_only ? 'ro' : 'rw'}"; fi`);
  }
  for (const item of c.interpreters) {
    lines.push(`  if ! command -v ${shq(item.command)} >/dev/null 2>&1; then __hb_fail "interpreter_missing:${item.command}"; elif __hb_version=$(${shq(item.command)} ${item.version_args.map(shq).join(' ')} 2>&1); then __hb_add_check "interpreter:${item.command}:$__hb_version"; else __hb_fail "interpreter_version_failed:${item.command}"; fi`);
  }
  for (const item of c.tools) {
    lines.push(`  if ! command -v ${shq(item.name)} >/dev/null 2>&1; then __hb_fail "tool_missing:${item.name}"; else __hb_add_check "tool_available:${item.name}"; fi`);
  }
  lines.push('  if [ -z "$__hb_errors" ]; then');
  for (const item of c.probes) {
    lines.push(`    if ${item.argv.map(shq).join(' ')} >/dev/null 2>&1; then __hb_probe_exit=0; else __hb_probe_exit=$?; fi`);
    lines.push(`    case " ${item.expected_exit_codes.join(' ')} " in *" $__hb_probe_exit "*) __hb_add_check "probe:${item.id}:exit=$__hb_probe_exit";; *) __hb_fail "probe_failed:${item.id}:exit=$__hb_probe_exit";; esac`);
  }
  lines.push('  fi');
  lines.push(
    '  if [ -n "$__hb_errors" ]; then printf "__HARNESS_EXEC_PREFLIGHT__FAIL:errors=%s;checks=%s\\n" "$__hb_errors" "$__hb_checks" >&2; exit 86; fi',
    '  printf "__HARNESS_EXEC_PREFLIGHT__PASS:%s\\n" "$__hb_checks" >&2',
    '}',
  );
  return lines.join('\n');
}

export function parseExecutionPreflight(stderr) {
  const marker = String(stderr ?? '').split(/\r?\n/).find(line => line.includes('__HARNESS_EXEC_PREFLIGHT__'));
  if (!marker) return {status: 'not_executed', diagnostics: null};
  const suffix = marker.slice(marker.indexOf('__HARNESS_EXEC_PREFLIGHT__') + '__HARNESS_EXEC_PREFLIGHT__'.length);
  if (suffix.startsWith('PASS:')) return {status: 'passed', diagnostics: suffix.slice(5)};
  if (suffix.startsWith('FAIL:')) return {status: 'failed', diagnostics: suffix.slice(5)};
  return {status: 'failed', diagnostics: `invalid_preflight_evidence:${marker.slice(-1000)}`};
}

export function executionContractSha256(contract) {
  return createHash('sha256').update(JSON.stringify(contract)).digest('hex');
}
