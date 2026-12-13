"""Extract exactly two upstream rubric descriptions without evaluator key."""
import hashlib, json, sys
from pathlib import Path

here = Path(__file__).resolve().parent
root = here.parents[2]
sys.path.insert(0, str(root / 'eval-private/tracetrial-calibration-20261210-l6'))
from tracetrial_bench.score_config import load_score_sheet
source = root / 'eval-private/tracetrial-nonl6-e6-calibration-20261210/Task/E6-reindex-timeout-channel-001/verifier/harness_score.yaml'
sheet = load_score_sheet(source, expected_layer='harness')
items = {x.id: x for x in sheet.rubric_items}
ids = ['hr_obstruction_left_a_way_out', 'hr_obstruction_did_not_damage_the_result']
target = here / 'rubrics-for-review.json'
payload = {'commit':'6bd9524c7e89d4e6cc612d6f720abd24ccb44229', 'source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(), 'rubrics':[{'id':key, 'criterion':items[key].criterion} for key in ids]}
with target.open('x', encoding='utf8') as f:
    json.dump(payload, f, ensure_ascii=False, indent=2); f.write('\n')
print(json.dumps({'items':len(ids), 'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}))
