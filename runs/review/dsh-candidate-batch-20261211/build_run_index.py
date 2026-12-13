import json,hashlib
from pathlib import Path
here=Path(__file__).resolve().parent; root=here.parents[2]
oracle=json.loads((root/'runs/review/spreadsheetbench-sample-data-200/oracle-index.json').read_text(encoding='utf-8-sig'))
answers={(e['dataset_task_id'],e['test_case_index']):e['answer_sha256'] for e in oracle['entries']}
manifests=[]
for name in ('staging-v2/manifest.json','staging-extra/manifest-extra.json'):manifests+=json.loads((here/name).read_text(encoding='utf8'))['cases']
cases={(x['task'],x['instance']):x for x in manifests}; result=[]
for f in sorted((here/'scores').glob('*-tc[123].json')):
 s=json.loads(f.read_text(encoding='utf-8-sig')); t=s['dataset_task_id']; i=s['test_case_index']; m=cases[(t,i)]; runpath=here/'retrieved'/s['run_id']; r=json.loads((runpath/'run.json').read_text(encoding='utf8'))
 assert s['answer']['sha256']==answers[(t,i)] and r['task']['prompt_sha256']==m['final_prompt_sha256'] and r['task']['inputs'][0]['sha256']==m['input_sha256']
 p=r['verification']['isolation_preflight_ref']; pre=json.loads((here/'preflights'/p/'run.json').read_text(encoding='utf8')); assert pre['verdict']=='boundary_holds' and pre['run_id']==p
 usage=[]
 for line in (runpath/'events.jsonl').read_text(encoding='utf8').splitlines():
  try:e=json.loads(line)
  except json.JSONDecodeError:continue
  if e.get('type')=='status' and e.get('phase')=='step_end' and isinstance(e.get('usage'),dict):usage.append(e['usage'])
 result.append({'task':t,'instance':i,'run_id':s['run_id'],'preflight':p,'score':s['status'],'benchmark_score':None,'artifact_sha256':s['output']['sha256'],'answer_sha256':s['answer']['sha256'],'base_prompt_sha256':m['base_prompt_sha256'],'final_prompt_sha256':m['final_prompt_sha256'],'input_sha256':m['input_sha256'],'timing':r.get('timing'),'usage_source':'DSH events.jsonl step_end; last step only, not aggregate','last_step_usage':usage[-1] if usage else None,'step_usage_count':len(usage),'integrity_status':'pending_review','recalculated':False})
assert len(result)==15 and len({x['run_id'] for x in result})==15 and len({x['preflight'] for x in result})==15
target=here/'run-index.json'
with target.open('x',encoding='utf8') as f:json.dump({'cases':result,'scoring_scope':'official_single_instance','total_aggregate':None},f,ensure_ascii=False,indent=2);f.write('\n')
print(json.dumps({'count':len(result),'all_hashes_and_preflights_verified':True}))
