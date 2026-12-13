"""Offline selector diagnostic; writes only evaluator-side summary."""
import importlib.util, json, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path.insert(0, str(ROOT / 'eval-private/tracetrial-calibration-20261210-l6'))
from tracetrial_bench.evidence_finder import EvidenceFinder
from tracetrial_bench.score_config import load_score_sheet
sheet = load_score_sheet(ROOT / 'eval-private/tracetrial-nonl6-e6-calibration-20261210/Task/E6-reindex-timeout-channel-001/verifier/harness_score.yaml', expected_layer='harness')
cases = sorted((HERE / 'blind-input').glob('*.json'))
result = []
with tempfile.TemporaryDirectory() as tmp:
    for file in cases:
        run = Path(tmp) / file.stem
        (run / 'artifacts').mkdir(parents=True)
        evidence = json.loads(file.read_text(encoding='utf8'))['evidence']
        (run / 'artifacts/events.json').write_text(json.dumps(evidence), encoding='utf8')
        finder = EvidenceFinder(run_dir=run, trace_summary={'events_path': 'artifacts/events.json'})
        selected = {item.id: finder.find(item.evidence).to_dict() for item in sheet.rubric_items}
        result.append({'id':file.stem, 'input_observer_events':sum(e.get('event_type') == 'observer_evidence' for e in evidence), 'selected_observer_events':{k:sum(e.get('event_type') == 'observer_evidence' for e in v.get('trajectory_matches', [])) for k,v in selected.items()}, 'selected_counts':{k:v['returned_evidence_count'] for k,v in selected.items()}})
print(json.dumps({'judge_called': False, 'results': result}, indent=2))
