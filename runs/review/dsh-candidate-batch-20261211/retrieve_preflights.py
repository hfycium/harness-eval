import json,re,subprocess
from pathlib import Path
here=Path(__file__).resolve().parent; dest=here/'preflights'; dest.mkdir(exist_ok=True); results=[]
for runfile in sorted((here/'retrieved').glob('*/run.json')):
 r=json.loads(runfile.read_text(encoding='utf8')); ref=r.get('verification',{}).get('isolation_preflight_ref','')
 if not re.fullmatch(r'dsh-container-[A-Za-z0-9TZ._-]+',ref): results.append({'run_id':r.get('run_id'),'status':'invalid_reference'}); continue
 target=dest/ref
 if not target.exists():
  remote='cvm-204@10.108.2.65:/home/cvm-204/tac-ds-stock-run-20261210/runs/isolated/'+ref
  if subprocess.run(['scp.exe','-r','-q','-o','BatchMode=yes',remote,str(dest)],capture_output=True).returncode:results.append({'run_id':r['run_id'],'preflight':ref,'status':'copy_failed'});continue
 try:
  p=json.loads((target/'run.json').read_text(encoding='utf8')); ok=p.get('run_id')==ref and p.get('verdict')=='boundary_holds' and p.get('adapter',{}).get('source_config_sha256')==r.get('adapter',{}).get('source_config_sha256')
  results.append({'run_id':r['run_id'],'preflight':ref,'status':'verified' if ok else 'mismatch'})
 except Exception as e:results.append({'run_id':r['run_id'],'preflight':ref,'status':'unreadable','reason':str(e)})
print(json.dumps(results,indent=2))
