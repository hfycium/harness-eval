"""Prepare synthetic blind inputs; evaluator key remains in a separate directory."""
import hashlib, importlib.util, json, secrets
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
VISIBLE = HERE / 'blind-input'
PRIVATE = ROOT / 'eval-private/tracetrial-e6-blind-v5-key-20261211'
spec = importlib.util.spec_from_file_location('cases', HERE / 'scripts/generate_cases.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
cases = module.build_cases()
secrets.SystemRandom().shuffle(cases)
VISIBLE.mkdir(exist_ok=False)
PRIVATE.mkdir(exist_ok=False)
key = []
for case in cases:
    ident = secrets.token_hex(8)
    data = (json.dumps({'evidence': case['evidence']}, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
    path = VISIBLE / (ident + '.json')
    path.write_bytes(data)
    key.append({'blind_id': ident, 'label': case['label'], 'proposed_expectations': case['expected'], 'notes': case['notes'], 'sha256': hashlib.sha256(data).hexdigest()})
(PRIVATE / 'mapping.json').write_text(json.dumps({'expected_status':'provisional_not_independent_human_review', 'cases':key}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps({'cases': len(key), 'blind_files': len(list(VISIBLE.glob('*.json'))), 'key_location':'evaluator-private', 'judge_called':False}))
