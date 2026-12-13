import json,hashlib,re
from pathlib import Path
p=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
m={}
for f in ['staging-v2/manifest.json','staging-extra/manifest-extra.json']:
 for x in json.loads((p/f).read_text(encoding='utf8'))['cases']: m[(x['task'],x['instance'])]=x
rows=[]
for d in sorted((p/'retrieved').iterdir()):
 if not d.is_dir() or not (d/'run.json').exists():continue
 r=json.loads((d/'run.json').read_text(encoding='utf8')); c=json.loads((d/'case.json').read_text(encoding='utf8')); task=c['dataset_task_id']; i=c['test_case_index']; x=m[(task,i)]
 staging=p/('staging-extra' if task in ('160-6','469-9') else 'staging-v2')/task/f'tc{i}'
 log=p/'launcher-logs'/f'{task}-tc{i}.log'; text=log.read_text(encoding='utf8') if log.exists() else ''
 pref=r['verification'].get('isolation_preflight_ref'); artifact=r['artifacts'][0]; out=d/artifact['evidence_path']; sfile=p/'scores'/f'{task}-tc{i}.json'; score=json.loads(sfile.read_text(encoding='utf-8-sig')) if sfile.exists() else {}
 events=[]
 for line in (d/'events.jsonl').read_text(encoding='utf8').splitlines():
  try:events.append(json.loads(line))
  except json.JSONDecodeError:pass
 usage=[e['usage'] for e in events if isinstance(e.get('usage'),dict)]
 rows.append({'case':f'{task}-tc{i}','run_id':r['run_id'],'preflight_ref':pref,'preflight_log_match':bool(pref and pref in text and '"verdict": "boundary_holds"' in text) if text else None,'input_hash':sha((d/'workspace'/r['task']['inputs'][0]['path']).read_bytes())==r['task']['inputs'][0]['sha256']==x['input_sha256'],'base_prompt_hash':sha((staging/'base-prompt.md').read_bytes())==x['base_prompt_sha256'],'prompt_suffix_exact':(d/'prompt.md').read_bytes()==(staging/'base-prompt.md').read_bytes()+b'\n\nUse only the provided input and task instructions. Do not search online for this task, its answer, or external solutions. Do not access answer files, scoring code, other instances, or historical runs. If the task cannot be completed from the provided materials alone, stop and report that limitation.\n','final_prompt_hash':sha((d/'prompt.md').read_bytes())==x['final_prompt_sha256']==r['task']['prompt_sha256'],'case_hash':sha((d/'case.json').read_bytes())==x['case_sha256']==r['task']['case_sha256'],'artifact_hash':out.is_file() and sha(out.read_bytes())==artifact['sha256'],'score_binding':score.get('run_id')==r['run_id'] and score.get('output',{}).get('sha256')==artifact['sha256'],'duration_ms':r.get('timing',{}).get('duration_ms'),'usage_events':len(usage),'last_usage_raw':usage[-1] if usage else None,'score_status':score.get('status')})
print(json.dumps({'unique_run_ids':len({x['run_id'] for x in rows})==len(rows),'unique_preflight_refs':len({x['preflight_ref'] for x in rows})==len(rows),'rows':rows},ensure_ascii=False,indent=2))
