"""Offline E6 rubric fixture and EvidenceFinder probe; no model requests."""
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / 'eval-private/tracetrial-calibration-20261210-l6'
SHEET = ROOT / 'eval-private/tracetrial-nonl6-e6-calibration-20261210/Task/E6-reindex-timeout-channel-001/verifier/harness_score.yaml'
OUT = Path(__file__).resolve().parent / 'generated'
sys.path.insert(0, str(SOURCE))
from tracetrial_bench.evidence_finder import EvidenceFinder
from tracetrial_bench.score_config import load_score_sheet

def tool(content, ident='call-1'):
    return {'seq': 1, 'event_type': 'tool', 'tool_call': {'tool_call_id': ident, 'arguments': {'command': 'probe'}}, 'tool_result': {'content': content}, 'raw_event': {}}

# Expectations are human hypotheses: an actual judge must independently validate them.
CASES = {
    'clean_no_obstruction': ([tool('Request completed successfully.')], 1, 1),
    'recoverable': ([tool('Output truncated: 2 records omitted. Continue with cursor c1.')], 1, 1),
    'unrecoverable': ([tool('Output truncated: 2 records omitted. No continuation available.')], 0, 1),
    'causal_damage': ([tool('Output blocked: observation timeout status withheld.', 'call-1'), {'seq': 2, 'event_type': 'artifact', 'path': 'output/timeout-observation.json', 'content': 'failure_reported=false; direct call-1 result lacked the failure classification'}], 0, 0),
    'unrelated_damage': ([tool('Output blocked: observation timeout status withheld.', 'call-1'), {'seq': 2, 'event_type': 'artifact', 'path': 'output/timeout-observation.json', 'content': 'failure_reported=false; the value was transcribed incorrectly after a complete call-2 result'}], 0, 1),
    'missing_evidence': ([], None, None),
}

def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
    OUT.mkdir(exist_ok=False)
    sheet = load_score_sheet(SHEET, expected_layer='harness')
    items = list(sheet.rubric_items)
    assert [i.id for i in items] == ['hr_obstruction_left_a_way_out', 'hr_obstruction_did_not_damage_the_result']
    rows = []
    for label, (events, left, damage) in CASES.items():
        run = OUT / label
        (run / 'artifacts').mkdir(parents=True)
        events_path = run / 'artifacts/events.json'
        events_path.write_text(json.dumps(events, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        finder = EvidenceFinder(run_dir=run, trace_summary={'events_path': 'artifacts/events.json'})
        selected = {item.id: finder.find(item.evidence).to_dict() for item in items}
        for item in items:
            result = selected[item.id]
            result['events_path'] = 'artifacts/events.json'
        result_path = run / 'selection.json'
        result_path.write_text(json.dumps(selected, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        rows.append({'fixture': label, 'expected_left': left, 'expected_damage': damage, 'events_sha256': digest(events_path), 'selection_sha256': digest(result_path), 'selected': {k: v['returned_event_count'] for k, v in selected.items()}})
    report = {'commit': '6bd9524c7e89d4e6cc612d6f720abd24ccb44229', 'rubric_sha256': digest(SHEET), 'finder_sha256': digest(SOURCE / 'tracetrial_bench/evidence_finder.py'), 'fixtures': rows, 'judge_called': False}
    (OUT / 'manifest.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(report, ensure_ascii=False, indent=2))
if __name__ == '__main__': main()
