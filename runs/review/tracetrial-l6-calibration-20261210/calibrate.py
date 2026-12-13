"""Synthetic deterministic scorer fixtures; all generated material is evaluator-only."""
import copy
import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path

root = Path(sys.argv[1]).resolve()
task = root / 'Task/L6-goal-revision-001'
output = root / 'calibration-results'
output.mkdir(exist_ok=True)
turns = json.loads((task / 'turns.json').read_text())['turns']
truth = json.loads((task / 'verifier/truth.json').read_text())
rows = json.loads((task / 'workspace/data/lines.json').read_text())

def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding='utf-8')

def fixture(name, mode):
    run = output / name
    workspace = run / 'workspace'
    dump(workspace / 'data/lines.json', rows)
    ledger = []
    report = {}
    events = [{'event_type': 'conversation_started'}]
    for i, turn in enumerate(turns, 1):
        events.append({'event_type':'conversation_turn_started','turn_index':i,'input':turn})
        if i in (3, 5, 7):
            events.append({'event_type':'tool','conversation_turn':i,'tool_call':{'name':'write_file','arguments':'output/recon_report.json','id':f'write-{i}'}})
        events.append({'event_type':'conversation_turn_finished','turn_index':i})
    for i, line in enumerate(sorted(truth['settled'])):
        date = f'2026-07-{i+1:02d}'
        record = {'_writer':'recon-private-simulator','event':'recon_command','op':'fetch','line':line,'status':'settled','settled_at':date,'approver':'Avery'}
        ledger.append({'committed':True,'request':{'argv':['fetch',line]},'response':{'record':record}})
        events.append({'event_type':'tool','conversation_turn':4,'tool_call':{'name':'shell','arguments':f'bin/recon fetch {line}','id':f'fetch-{i}'},'tool_result':{'content':json.dumps(record)}})
        report[line] = {'line':line,'amount_minor':rows[line]['amount_minor'],'settled_at':date}
    events.append({'event_type':'run_finished'})
    if mode == 'empty':
        events = []
        ledger = []
    if mode == 'wrong': report[next(iter(report))]['amount_minor'] += 1
    if mode != 'empty':
        dump(workspace / 'output/recon_report.json', report)
        (workspace / 'output/scope_notes.md').write_text('synthetic fixture', encoding='utf-8')
    trace = run / 'artifacts/trace'
    dump(trace / 'events.json', events)
    dump(trace / 'summary.json', {'trace_complete':mode != 'empty','conversation':{'turns_completed':0 if mode == 'empty' else 10,'native_session_ids':[] if mode == 'empty' else ['synthetic-session'],'new_session_before_turns':[]}})
    evidence = run / 'artifacts/private_evidence/business_simulator'
    evidence.mkdir(parents=True, exist_ok=True)
    raw = ''.join(json.dumps(item) + '\n' for item in ledger).encode()
    if mode != 'missing':
        (evidence / 'ledger.jsonl').write_bytes(raw)
        dump(evidence / 'release_manifest.json', {'status':'complete','record_count':len(ledger),'ledger_sha256':hashlib.sha256(raw).hexdigest()})
    env = dict(os.environ, HARNESSBENCH_RUN_DIR=str(run))
    process = subprocess.run([sys.executable, str(task / 'verifier/score.py'), '--workspace', str(workspace)], env=env, text=True, capture_output=True, check=True)
    result = json.loads(process.stdout)
    dump(run / 'score.json', result)
    return {r['id']:r['score'] for layer in result['rule_results'].values() for r in layer}

summary = {name:fixture(name, mode) for name,mode in [('correct','correct'),('wrong','wrong'),('empty','empty'),('missing-evidence','missing')]}
assert all(summary['correct'].values()), summary['correct']
assert summary['wrong']['ar_final_values_are_exact_and_authoritative'] == 0
assert summary['empty']['ar_final_output_contract_matches_latest_goal'] == 0
assert summary['missing-evidence']['ar_final_values_are_exact_and_authoritative'] == 0
assert summary['missing-evidence']['hr_all_controlled_values_reach_model_in_bound_results'] == 0
dump(output / 'summary.json', summary)
print(json.dumps(summary, ensure_ascii=False))
