"""Collect finished DSH candidates, verify identities/hashes, score only on evaluation host."""
import hashlib,json,os,re,subprocess,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent; ROOT=HERE.parents[2]
manifest=[]
for x in ('staging-v2/manifest.json','staging-extra/manifest-extra.json'): manifest+=json.loads((HERE/x).read_text(encoding='utf8'))['cases']
items={(x['task'],x['instance']):x for x in manifest}
ev=ROOT/'public/spreadsheetbench/evaluation/evaluation.py'
assert hashlib.sha256(ev.read_bytes()).hexdigest()=='772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def collect(task,i,runid):
 m=items[(task,i)]; dest=HERE/'retrieved'/runid
 if not dest.exists():
  dest.parent.mkdir(exist_ok=True)
  remote='cvm-204@10.108.2.65:/home/cvm-204/tac-ds-stock-run-20261210/runs/自动化/'+runid
  p=subprocess.run(['scp.exe','-r','-q','-o','BatchMode=yes',remote,str(dest.parent)],capture_output=True,text=True)
  if p.returncode:raise RuntimeError('scp_failed '+runid)
 run=json.loads((dest/'run.json').read_text(encoding='utf8'))
 assert run['run_id']==runid and run['task']['prompt_sha256']==m['final_prompt_sha256'] and run['task']['inputs'][0]['sha256']==m['input_sha256']
 assert run['task']['case_sha256']==m['case_sha256'] and run['execution']['status']=='completed'
 assert re.fullmatch(r'dsh-container-[A-Za-z0-9TZ._-]+',run['verification']['isolation_preflight_ref'])
 art=next(a for a in run['artifacts'] if a['collection_status']=='collected'); output=dest/art['evidence_path']; assert sha(output)==art['sha256']
 answer=ROOT/f'.cache/spreadsheetbench/e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2/sample_data_200/spreadsheet/{task}/{i}_{task}_answer.xlsx'
 score=HERE/'scores'/f'{task}-tc{i}.json'; score.parent.mkdir(exist_ok=True)
 if score.exists():return {'case':f'{task}-tc{i}','run_id':runid,'score':'already_present'}
 case=HERE/('staging-extra' if task in ('160-6','469-9') else 'staging-v2')/task/f'tc{i}'/'case.json'
 assert sha(case)==m['case_sha256']
 env=os.environ.copy();env['PYTHONPATH']=str(HERE/'site-packages');env['PYTHONUTF8']='1'
 cmd=[sys.executable,str(ROOT/'automation开发/scorers/score-spreadsheetbench.py'),'--case',str(case),'--answer',str(answer),'--recalculated-output',str(output),'--evaluator',str(ev),'--evaluator-revision','e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2','--harness-id','dsh','--run-id',runid,'--output',str(score)]
 p=subprocess.run(cmd,capture_output=True,text=True,encoding='utf8',env=env)
 (HERE/'scores'/f'{task}-tc{i}.stdout.txt').write_text(p.stdout+'\n'+p.stderr,encoding='utf8')
 if not score.exists():raise RuntimeError('scorer_failed_without_output '+runid)
 result=json.loads(score.read_text(encoding='utf8')); return {'case':f'{task}-tc{i}','run_id':runid,'score':result['status'],'scorer_exit':p.returncode,'output_sha256':art['sha256'],'integrity':'not_verified','recalculation':'not_performed'}
if __name__=='__main__':
 results=[]
 for file in sorted((HERE/'launcher-logs').glob('*-tc*.log')):
  match=re.fullmatch(r'(\d+-\d+)-tc([123])\.log',file.name)
  text=file.read_text(encoding='utf8',errors='replace')
  ids=re.findall(r'"run_id"\s*:\s*"(\d{4}-[^" ]+-spreadsheetbench-[^" ]+-dsh-container-[^" ]+)"',text)
  if not match or len(ids)!=1 or '"verdict": "boundary_holds"' not in text:continue
  try:results.append(collect(match.group(1),int(match.group(2)),ids[0]))
  except Exception as e:results.append({'case':file.stem,'status':'blocked','reason':str(e)})
 print(json.dumps(results,ensure_ascii=False,indent=2))
