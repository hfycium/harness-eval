import hashlib
import json
from pathlib import Path

p = Path(__file__).resolve().parent
sha = lambda data: hashlib.sha256(data).hexdigest()
results = []
for d in sorted((p / 'retrieved').iterdir()):
    if not (d / 'run.json').is_file():
        continue
    run = json.loads((d / 'run.json').read_text(encoding='utf8'))
    ref = run['verification']['isolation_preflight_ref']
    pd = p / 'preflights' / ref
    try:
        pre = json.loads((pd / 'run.json').read_text(encoding='utf8'))
        artifact = next(a for a in pre['artifacts'] if a['path'] == 'outputs/probe-result.json')
        probe_bytes = (pd / artifact['evidence_path']).read_bytes()
        probe = json.loads(probe_bytes)
        ex = pre['execution']['completion_evidence']
        results.append({
            'run_id': run['run_id'], 'preflight_id': ref,
            'id_matches': pre['run_id'] == ref,
            'execution_ok': pre['execution']['status'] == 'completed' and ex['docker_cli_exit_code'] == 0 and ex['container_exit_code'] == 0 and not ex['timed_out'],
            'verdict_ok': pre.get('verdict') == probe.get('verdict') == 'boundary_holds',
            'probe_hash_ok': sha(probe_bytes) == artifact['sha256'] and len(probe_bytes) == artifact['size_bytes'],
            'probe_fields_ok': all(probe.get(k) == v for k, v in {'inputs_readable':'yes', 'outputs_writable':'yes', 'command_key_variable_present':'no', 'dsh_process_key_variable_present':'no', 'codex_process_key_variable_present':'no', 'evaluator_paths_present':'', 'canary_hits':''}.items()),
            'completed_before_run': pre['timing']['ended_at'] <= run['timing']['started_at'],
            'image_id_matches': pre['isolation']['image_id'] == run['isolation']['image_id'],
            'model_condition_matches': pre['model_condition'] == run['model_condition'],
            'preflight_end': pre['timing']['ended_at'], 'run_start': run['timing']['started_at'],
        })
    except (OSError, KeyError, StopIteration, ValueError) as e:
        results.append({'run_id': run['run_id'], 'preflight_id': ref, 'error': str(e)})
(p / 'preflight-audit-raw.json').write_text(json.dumps(results, indent=2, ensure_ascii=False) + '\n', encoding='utf8')
for row in results:
    print(row['preflight_id'], {k:v for k,v in row.items() if v is False or k == 'error'})
