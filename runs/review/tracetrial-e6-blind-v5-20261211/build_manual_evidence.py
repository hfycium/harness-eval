"""Make review-only blind evidence; never output scores or private mapping."""
import hashlib, json, re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
ORIGINAL = HERE / 'blind-input'
DEST = HERE / 'manual-review-only'
PRIVATE = ROOT / 'eval-private/tracetrial-e6-blind-v5-key-20261211'
original_summary = json.loads((PRIVATE / 'selector-summary.json').read_text(encoding='utf-8-sig'))
by_id = {x['id']: x for x in original_summary['results']}
files = sorted(ORIGINAL.glob('*.json'))
if len(files) != 8 or {p.stem for p in files} != set(by_id):
    raise ValueError('incomplete or inconsistent input/selector set')
prepared = []
for file in files:
    src = file.read_bytes()
    obj = json.loads(src)
    if set(obj) != {'evidence'} or not isinstance(obj['evidence'], list):
        raise ValueError('unexpected source schema')
    observer = [e for e in obj['evidence'] if e.get('event_type') == 'observer_evidence']
    old = by_id[file.stem]
    if len(observer) != old['input_observer_events'] or any(old['selected_observer_events'].values()):
        raise ValueError('old selector audit mismatch')
    body = {'mode': 'manual_review_only', 'automatic_scoring': 'prohibited',
            'provenance': 'synthetic material, observer assertions are not independent native capture',
            'evidence': obj['evidence']}
    data = (json.dumps(body, ensure_ascii=False, indent=2) + '\n').encode('utf8')
    if re.search(rb'(?i)([a-z]:\\|/home/|evaluator-private|proposed_expectations|blind-key)', data):
        raise ValueError('potential path or answer leakage')
    prepared.append((file.stem, src, data, len(observer), old['selected_counts']))
DEST.mkdir(exist_ok=False)
results = []
for ident, src, data, count, selected in prepared:
    (DEST / (ident + '.json')).write_bytes(data)
    results.append({'id': ident, 'before_sha256': hashlib.sha256(src).hexdigest(),
                    'after_sha256': hashlib.sha256(data).hexdigest(),
                    'before_selector_counts': selected, 'before_observer_selected': 0,
                    'after_manually_supplied_observer': count, 'automatic_score': 'not_performed'})
(PRIVATE / 'manual-review-audit.json').write_text(json.dumps({'cases':results, 'judge_called':False}, indent=2) + '\n', encoding='utf8')
print(json.dumps({'cases':len(results), 'observer_supplement_cases':sum(x['after_manually_supplied_observer'] > 0 for x in results), 'automatic_scoring':'prohibited', 'judge_called':False}))
