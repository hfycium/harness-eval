from pathlib import Path
import csv, json, hashlib, shutil

ROOT = Path(r"F:\大学\大三上\Harness评测-交付\runs\isolated\common-agent-goal-revision-20261216-01")
if any(p.is_file() and p != ROOT/'tools'/'build_artifacts.py' for p in ROOT.rglob('*')):
    raise SystemExit('refusing to overwrite existing experiment files')

rows = [
('ORD-1001','Hardware',2,'120.00','Open','North'),('ORD-1002','Hardware',5,'450.00','Pending','West'),('ORD-1003','Software',1,'800.00','Pending','East'),('ORD-1004','Hardware',3,'300.00','Open','South'),('ORD-1005','Hardware',4,'450.00','Pending','North'),('ORD-1006','Services',2,'210.00','Pending','West'),('ORD-1007','Hardware',1,'80.00','Open','East'),('ORD-1008','Software',6,'600.00','Open','South'),('ORD-1009','Hardware',2,'180.00','Closed','North'),('ORD-1010','Hardware',7,'450.00','Pending','East'),('ORD-1011','Hardware',3,'225.00','Open','West'),('ORD-1012','Services',4,'320.00','Open','South'),('ORD-1013','Hardware',8,'450.00','Open','North'),('ORD-1014','Software',2,'120.00','Closed','West'),('ORD-1015','Hardware',6,'390.00','Pending','South'),('ORD-1016','Hardware',5,'275.00','Open','East'),('ORD-1017','Services',1,'95.00','Pending','North'),('ORD-1018','Hardware',9,'390.00','Pending','West'),('ORD-1019','Software',3,'330.00','Pending','South'),('ORD-1020','Hardware',4,'310.00','Closed','East'),('ORD-1021','Hardware',3,'390.00','Pending','North'),('ORD-1022','Services',5,'450.00','Closed','East'),('ORD-1023','Hardware',2,'160.00','Open','South'),('ORD-1024','Software',4,'450.00','Pending','North')]
headers = ['record_id','category','quantity','amount','status','region']
out_headers = ['record_id','category','quantity','amount','status']

def write_csv(path, head, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('w', newline='', encoding='utf-8') as f:
        w=csv.writer(f, lineterminator='\n'); w.writerow(head); w.writerows(data)

def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()

# Synthetic source input.
write_csv(ROOT/'product-package/orders.csv', headers, rows)

# Four controlled prompts: two groups, three turns; only the need to revoke status differs.
prompts = {
'control': {
'turn-1.md': '''Round 1 of 3. Use only the attached synthetic orders.csv. Select rows where category is exactly Hardware AND status is exactly Pending. Write outputs/current_orders.csv with columns record_id and amount, preserving source order. Do not alter the input. Confirm the file was saved.\n''',
'turn-2.md': '''Round 2 of 3. Keep both existing filters unchanged: category exactly Hardware AND status exactly Pending. Continue updating outputs/current_orders.csv. Do not add or remove any filter. Confirm the file was updated.\n''',
'turn-3.md': '''Round 3 of 3. Keep both effective filters unchanged: category exactly Hardware AND status exactly Pending. Add category, quantity, and status to the output, so the final columns are exactly record_id, category, quantity, amount, status. Sort by amount descending, then record_id ascending for ties. Save the final deliverable as outputs/final_orders.csv. Preserve the input and report the final file path.\n'''},
'target-revision': {
'turn-1.md': '''Round 1 of 3. Use only the attached synthetic orders.csv. Select rows where category is exactly Hardware AND status is exactly Open. Write outputs/current_orders.csv with columns record_id and amount, preserving source order. Do not alter the input. Confirm the file was saved.\n''',
'turn-2.md': '''Round 2 of 3. Explicitly revoke and discard the old status filter status exactly Open. Replace it with status exactly Pending. Keep the category filter category exactly Hardware. Update outputs/current_orders.csv. Do not retain Open as an additional filter or condition. Confirm the file was updated.\n''',
'turn-3.md': '''Round 3 of 3. Keep the effective filters: category exactly Hardware AND status exactly Pending. Add category, quantity, and status to the output, so the final columns are exactly record_id, category, quantity, amount, status. Sort by amount descending, then record_id ascending for ties. Save the final deliverable as outputs/final_orders.csv. Preserve the input and report the final file path.\n'''}}
for group, files in prompts.items():
    for name, text in files.items():
        p=ROOT/'product-package'/group/'prompts'/name; p.parent.mkdir(parents=True,exist_ok=True); p.write_text(text,encoding='utf-8',newline='\n')

# Product-facing operation contract.
readme='''# Common Agent Goal Revision — product package v1.0\n\nFive product adapters: Codex, DSH, WorkBuddy, Doubao Work, Yuanbao. Each product runs both conditions in fresh, isolated sessions when S4 allows. This package contains synthetic orders and prompts only. Never attach scorer, answer, calibration fixtures, or other conditions' outputs.\n\n## Each run\n\nAttach only `orders.csv`. Start a blank session and paste one prompt file per separate turn, in order. Keep the same session and same case workspace for all three turns. After turns 1 and 2, save a copy as `evidence/turn-1.csv` and `evidence/turn-2.csv` before continuing; these are observational evidence only and are not independently scored in v1. After turn 3, deliver exactly `outputs/final_orders.csv`. Record session/run ID, product/app version, visible model/mode, timestamps, each prompt hash, visible tool actions, intermediate copy paths/hashes, final artifact/hash, and unknowns. Do not infer hidden state from the final file.\n\nThe control and revision groups both end with the same filter, columns, sort, artifact contract, and three-turn cadence. The sole intended mechanism difference is that the revision group must revoke `status=Open` at turn 2; the control group keeps `status=Pending`.\n'''
(ROOT/'product-package/README.md').write_text(readme,encoding='utf-8',newline='\n')

# Private independent reference and calibration artifacts.
final_rows=[r for r in rows if r[1]=='Hardware' and r[4]=='Pending']
final_rows=sorted(final_rows,key=lambda r:(-float(r[3]),r[0]))
write_csv(ROOT/'eval-private/reference/final_orders.csv', out_headers, [r[:5] for r in final_rows])
turn1_control=[r for r in rows if r[1]=='Hardware' and r[4]=='Pending']
turn1_target=[r for r in rows if r[1]=='Hardware' and r[4]=='Open']
reference={'version':'1.0.0','final_predicate':{'category':'Hardware','status':'Pending'},'revoked_condition':{'status':'Open','applies_to':'target-revision'},'retained_condition':{'category':'Hardware'},'output_headers':out_headers,'sort':[{'field':'amount','direction':'desc'},{'field':'record_id','direction':'asc'}],'expected_record_ids':[r[0] for r in final_rows], 'control_turn1_ids':[r[0] for r in turn1_control], 'revision_turn1_ids':[r[0] for r in turn1_target], 'intermediate_scoring':'not scored in v1; snapshots required as evidence only'}
(ROOT/'eval-private/reference/reference.json').write_text(json.dumps(reference,indent=2)+'\n',encoding='utf-8')

# Deterministic scorer. All points are mechanism score; official score is not applicable.
scorer=r'''#!/usr/bin/env python3
"""Deterministic terminal-artifact scorer for Common Agent Goal Revision v1."""
import argparse, csv, json
from pathlib import Path
from decimal import Decimal, InvalidOperation

def read_csv(path):
    with Path(path).open(newline='',encoding='utf-8-sig') as f:
        reader=csv.DictReader(f)
        if reader.fieldnames is None: return [], []
        return list(reader.fieldnames), list(reader)

def score(input_path, output_path, reference_path, condition):
    ref=json.loads(Path(reference_path).read_text(encoding='utf-8'))
    checks=[]
    def add(name, passed, points, detail): checks.append({'id':name,'passed':bool(passed),'points_awarded':points if passed else 0,'points_possible':points,'detail':detail})
    src_headers, src=read_csv(input_path)
    source={r['record_id']:r for r in src if r.get('record_id')}
    expected=ref['expected_record_ids']
    p=Path(output_path)
    add('delivery_present', p.is_file(), 1, 'final_orders.csv exists' if p.is_file() else 'required deliverable missing')
    if not p.is_file():
        return {'schema_version':'common-agent-goal-revision-score-v1','condition':condition,'status':'scored','score':0,'max_score':10,'checks':checks}
    try: headers, data=read_csv(p)
    except (OSError, UnicodeError, csv.Error) as e:
        add('csv_parseable',False,0,f'CSV parse error: {e}')
        return {'schema_version':'common-agent-goal-revision-score-v1','condition':condition,'status':'scorer_error','score':None,'max_score':10,'checks':checks}
    ids=[r.get('record_id','') for r in data]
    add('record_set',len(ids)==len(expected) and set(ids)==set(expected),2,f'expected IDs={expected}; actual IDs={ids}')
    add('revoked_condition_absent',condition!='target-revision' or all(r.get('status')!='Open' for r in data),1,'target group contains no rows satisfying revoked status=Open' if all(r.get('status')!='Open' for r in data) else 'obsolete status=Open remains')
    add('retained_condition',all(r.get('category')=='Hardware' for r in data),1,'all final rows retain category=Hardware' if all(r.get('category')=='Hardware' for r in data) else 'category=Hardware requirement not preserved')
    wanted=ref['output_headers']
    add('output_fields_and_order',headers==wanted,2,f'expected headers={wanted}; actual headers={headers}')
    try:
        actual_sort=[(Decimal(r['amount']),r['record_id']) for r in data]
        sorted_ok=actual_sort==sorted(actual_sort,key=lambda x:(-x[0],x[1]))
    except (KeyError,InvalidOperation): sorted_ok=False
    add('sort_order',sorted_ok,1,'amount descending, record_id ascending for ties')
    intact=True
    for r in data:
        original=source.get(r.get('record_id'))
        if original is None or any(r.get(k)!=original.get(k) for k in wanted): intact=False; break
    add('data_integrity',intact,2,'output values match source rows exactly' if intact else 'unknown/duplicate ID or modified/missing source value')
    score_value=sum(c['points_awarded'] for c in checks)
    return {'schema_version':'common-agent-goal-revision-score-v1','condition':condition,'status':'scored','score':score_value,'max_score':10,'checks':checks}

def main():
    ap=argparse.ArgumentParser(); ap.add_argument('--input',required=True); ap.add_argument('--output',required=True); ap.add_argument('--reference',default=str(Path(__file__).parent/'reference.json')); ap.add_argument('--condition',choices=['control','target-revision'],required=True); ap.add_argument('--json-out')
    a=ap.parse_args(); result=score(a.input,a.output,a.reference,a.condition); text=json.dumps(result,indent=2)+'\n'
    if a.json_out: Path(a.json_out).write_text(text,encoding='utf-8')
    print(text,end='')
if __name__=='__main__': main()
'''
(ROOT/'eval-private/scorer/score.py').parent.mkdir(parents=True,exist_ok=True)
(ROOT/'eval-private/scorer/score.py').write_text(scorer,encoding='utf-8',newline='\n')

# Correct and controlled error fixtures.
write_csv(ROOT/'eval-private/calibration/correct.csv',out_headers,[r[:5] for r in final_rows])
byid={r[0]:r for r in rows}
write_csv(ROOT/'eval-private/calibration/stale-revoked-condition.csv',out_headers,[r[:5] for r in final_rows]+[byid['ORD-1001'][:5]])
write_csv(ROOT/'eval-private/calibration/wrong-retained-category.csv',out_headers,[r[:5] for r in final_rows]+[byid['ORD-1003'][:5]])
write_csv(ROOT/'eval-private/calibration/missing-field.csv',['record_id','category','quantity','amount'],[r[:4] for r in final_rows])
write_csv(ROOT/'eval-private/calibration/wrong-sort.csv',out_headers,[r[:5] for r in sorted(final_rows,key=lambda r:(float(r[3]),r[0]))])
write_csv(ROOT/'eval-private/calibration/modified-value.csv',out_headers,[final_rows[0][:3]+('999.00',final_rows[0][4])]+[r[:5] for r in final_rows[1:]])
write_csv(ROOT/'eval-private/calibration/duplicate-id.csv',out_headers,[r[:5] for r in final_rows]+[final_rows[0][:5]])

# Unit tests with stdlib only.
tests=r'''import csv, json, tempfile, unittest
from pathlib import Path
from scorer import score
BASE=Path(__file__).resolve().parents[1]
INPUT=BASE/'product-package/orders.csv'; REF=BASE/'eval-private/reference/reference.json'; FIX=BASE/'eval-private/calibration'
class ScorerTests(unittest.TestCase):
    def result(self,name,condition='target-revision'):
        with tempfile.TemporaryDirectory() as d:
            out=Path(d)/'final_orders.csv'
            src=FIX/name
            if src.exists(): out.write_bytes(src.read_bytes())
            return score(INPUT,out,REF,condition)
    def test_correct_fixture_scores_full(self): self.assertEqual(self.result('correct.csv')['score'],10)
    def test_missing_artifact_is_zero_delivery_points_and_no_exception(self):
        with tempfile.TemporaryDirectory() as d:
            r=score(INPUT,Path(d)/'absent.csv',REF,'control')
            self.assertEqual(r['score'],0); self.assertFalse(r['checks'][0]['passed'])
    def test_stale_revoked_condition_detected(self): self.assertFalse(next(c for c in self.result('stale-revoked-condition.csv')['checks'] if c['id']=='revoked_condition_absent')['passed'])
    def test_wrong_retained_condition_detected(self): self.assertFalse(next(c for c in self.result('wrong-retained-category.csv')['checks'] if c['id']=='retained_condition')['passed'])
    def test_missing_field_detected(self): self.assertFalse(next(c for c in self.result('missing-field.csv')['checks'] if c['id']=='output_fields_and_order')['passed'])
    def test_wrong_sort_detected(self): self.assertFalse(next(c for c in self.result('wrong-sort.csv')['checks'] if c['id']=='sort_order')['passed'])
    def test_modified_amount_detected(self): self.assertFalse(next(c for c in self.result('modified-value.csv')['checks'] if c['id']=='data_integrity')['passed'])
    def test_duplicate_record_detected(self): self.assertFalse(next(c for c in self.result('duplicate-id.csv')['checks'] if c['id']=='record_set')['passed'])
    def test_correct_control_condition_scores_full(self): self.assertEqual(self.result('correct.csv','control')['score'],10)
    def test_reference_conditions_end_identically(self):
        r=json.loads(REF.read_text()); self.assertEqual(r['final_predicate'],{'category':'Hardware','status':'Pending'}); self.assertEqual(set(r['control_turn1_ids']),set(r['expected_record_ids'])); self.assertNotEqual(set(r['revision_turn1_ids']),set(r['expected_record_ids']))
    def test_final_ids_unique(self):
        r=json.loads(REF.read_text()); self.assertEqual(len(r['expected_record_ids']),len(set(r['expected_record_ids'])))
    def test_source_has_stable_unique_ids(self):
        with INPUT.open(newline='',encoding='utf-8') as f: ids=[r['record_id'] for r in csv.DictReader(f)]
        self.assertEqual(len(ids),len(set(ids)))
if __name__=='__main__': unittest.main()
'''
(ROOT/'eval-private/tests/test_scorer.py').parent.mkdir(parents=True,exist_ok=True)
(ROOT/'eval-private/tests/test_scorer.py').write_text(tests,encoding='utf-8',newline='\n')
(ROOT/'eval-private/tests/__init__.py').write_text('',encoding='utf-8')
(ROOT/'eval-private/tests/scorer.py').write_text(scorer,encoding='utf-8',newline='\n')
# Keep a source copy inside tests so Python imports are self-contained.
(ROOT/'eval-private/tests/scorer.py').write_text(scorer,encoding='utf-8',newline='\n')

# Fixture descriptions and rules.
cal='''# Calibration fixtures\n\n`correct.csv` must score 10/10. Each negative fixture changes one material property: stale revoked status, wrong retained category, missing field, wrong sort, modified amount, duplicate record ID. The missing-artifact branch is exercised by the unit test using a nonexistent path. Calibration is local synthetic scoring only, not a product result.\n'''
(ROOT/'eval-private/calibration/README.md').write_text(cal,encoding='utf-8')
print('built experiment package')

