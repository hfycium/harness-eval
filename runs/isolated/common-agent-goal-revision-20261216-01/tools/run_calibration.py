import json, sys, tempfile, hashlib
from pathlib import Path
from unittest.mock import patch

root=Path(sys.argv[1]).resolve(); sys.path.insert(0,str(root/'eval-private'/'scorer'))
import score as scorer
source=root/'product-package'/'orders.csv'; ref=root/'eval-private'/'reference'/'reference.json'; fixtures=root/'eval-private'/'calibration'; rows=[]

def record(name,condition,expected_status,expected_score,call):
    result=call(); actual=(result['status'],result['score']); expected=(expected_status,expected_score)
    rows.append({'sample_id':f'CAL-{len(rows)+1:02d}','fixture':name,'condition':condition,
                 'expected':{'status':expected_status,'score':expected_score},
                 'actual':{'status':actual[0],'score':actual[1]},'passed':actual==expected,
                 'failed_checks':[c['id'] for c in result.get('checks',[]) if not c['passed']],
                 'diagnostics':[c['detail'] for c in result.get('checks',[]) if c['id'].endswith('_diagnostic')]})

for name in ['correct.csv','stale-revoked-condition.csv','wrong-retained-category.csv','missing-field.csv','wrong-sort.csv','modified-value.csv','duplicate-id.csv','no-op-empty.csv','malformed-row.csv']:
  for condition in ['control','target-revision']:
    record(name,condition,'scored' if name not in ['missing-field.csv','malformed-row.csv'] else 'product_output_invalid',
           1 if name in ['missing-field.csv','malformed-row.csv'] else ({'correct.csv':10,'stale-revoked-condition.csv':9,'wrong-retained-category.csv':9,'wrong-sort.csv':9,'modified-value.csv':8,'duplicate-id.csv':7,'no-op-empty.csv':3}[name]),
           lambda n=name,c=condition:scorer.score(source,fixtures/n,ref,c,'verified'))
for condition in ['control','target-revision']:
  record('missing-deliverable.csv',condition,'product_delivery_error',0,lambda c=condition:scorer.score(source,fixtures/'does-not-exist.csv',ref,c,'verified'))
for evidence in ['missing','unknown']:
  for condition in ['control','target-revision']:
    status='unscorable' if evidence=='missing' else 'unknown'
    record(f'run-association-{evidence}',condition,status,None,lambda e=evidence,c=condition:scorer.score(source,fixtures/'correct.csv',ref,c,e))
with patch.object(scorer,'_score_impl',side_effect=RuntimeError('calibration injected evaluator fault')):
  record('injected-internal-fault','control','scorer_error',None,lambda:scorer.score(source,fixtures/'correct.csv',ref,'control','verified'))
with tempfile.TemporaryDirectory() as td:
  bad=Path(td)/'bad-encoding.csv'; bad.write_bytes(b'\xff\xfe')
  record('invalid-encoding.csv','target-revision','product_output_invalid',1,lambda:scorer.score(source,bad,ref,'target-revision','verified'))
with tempfile.TemporaryDirectory() as td:
  badref=Path(td)/'bad-reference.json'; badref.write_text('{broken',encoding='utf-8')
  record('invalid-evaluator-reference','control','scorer_error',None,lambda:scorer.score(source,fixtures/'correct.csv',badref,'control','verified'))

assert len(rows)==27, len(rows)
out=root/'eval-private'/'results'/'calibration-results.json'
payload={'calibration_version':'2.0.0','product_run':False,'scorer_sha256':hashlib.sha256((root/'eval-private'/'scorer'/'score.py').read_bytes()).hexdigest(),'sample_count':len(rows),'passed_count':sum(r['passed'] for r in rows),'rows':rows}
out.write_text(json.dumps(payload,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'path':str(out),'sample_count':len(rows),'passed_count':payload['passed_count'],'all_passed':all(r['passed'] for r in rows),'scorer_sha256':payload['scorer_sha256']},indent=2))
if not all(r['passed'] for r in rows): sys.exit(1)
