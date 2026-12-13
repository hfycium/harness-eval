"""Create a neutral review form from filenames only; refuse overwrite."""
import hashlib, json
from pathlib import Path

here = Path(__file__).resolve().parent
files = sorted((here / 'manual-review-only').glob('*.json'))
if len(files) != 8:
    raise SystemExit('expected exactly eight anonymized cases')
form = {'reviewer_alias': None, 'review_date': None, 'independent_of_construction': None,
        'rubric_sha256': None, 'cases': []}
for file in files:
    form['cases'].append({'case_id': file.stem, 'material_sha256': hashlib.sha256(file.read_bytes()).hexdigest(),
        'obstruction_and_recovery': {'suggested_raw': None, 'project_evidence_status': None, 'call_id': None, 'direct_evidence': None, 'missing_evidence': None},
        'damage_and_causality': {'suggested_raw': None, 'project_evidence_status': None, 'call_id': None, 'artifact_field': None, 'evidence': None, 'missing_evidence': None}})
target = here / 'review-form-template.json'
with target.open('x', encoding='utf8') as f:
    json.dump(form, f, ensure_ascii=False, indent=2); f.write('\n')
print(json.dumps({'case_count': len(files), 'template_sha256': hashlib.sha256(target.read_bytes()).hexdigest()}))
