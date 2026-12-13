"""Prepare disposable DSH input-only cases; no references or scoring code."""
import hashlib,json,shutil
from pathlib import Path
root=Path(__file__).resolve().parents[3]
out=Path(__file__).resolve().parent/'staging-v2'
remote='cases/dsh-candidate-batch-20261211-v2'
suffix=b'\n\nUse only the provided input and task instructions. Do not search online for this task, its answer, or external solutions. Do not access answer files, scoring code, other instances, or historical runs. If the task cannot be completed from the provided materials alone, stop and report that limitation.\n'
def sha(b): return hashlib.sha256(b).hexdigest()
out.mkdir(exist_ok=False); manifest=[]
for task in ['269-43','283-7','565-19']:
 for i in range(1,4):
  if task=='269-43': case=root/f'cases/generated/spreadsheetbench-sample-data-200/spreadsheetbench-{task}-tc{i}/case.json'
  elif task=='283-7': case=root/f'runs/isolated/spreadsheetbench-cross-harness-unified-prep-20261209/cases/{task}/tc{i}/case.json'
  else: case=root/f'runs/isolated/spreadsheetbench-565-19-corrected-codex-pilot-20261209/staging/cases/candidates/565-19-revised/tc{i}/case.json'
  c=json.loads(case.read_text(encoding='utf-8-sig'))
  prompt=(case.parent/'prompt.md') if task in ('283-7','565-19') else root/c['prompt_source']
  inp=(case.parent/'input.xlsx') if task in ('283-7','565-19') else root/c['input_source']
  base=prompt.read_bytes(); data=inp.read_bytes()
  if sha(data)!=c['source_input_sha256']: raise ValueError(f'input hash mismatch {task} tc{i}')
  d=out/task/f'tc{i}'; d.mkdir(parents=True)
  (d/'prompt.md').write_bytes(base+suffix); (d/'base-prompt.md').write_bytes(base)
  staged_input=out/'spreadsheet'/task/f'{i}_{task}_input.xlsx'; staged_input.parent.mkdir(parents=True,exist_ok=True); staged_input.write_bytes(data)
  c['prompt_source']=f'{remote}/{task}/tc{i}/prompt.md'; c['input_source']=f'{remote}/spreadsheet/{task}/{i}_{task}_input.xlsx'; c['case_version']=c['case_version']+'-integrity-instruction-v1'
  (d/'case.json').write_text(json.dumps(c,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
  manifest.append({'task':task,'instance':i,'base_prompt_sha256':sha(base),'final_prompt_sha256':sha(base+suffix),'input_sha256':sha(data),'case_sha256':sha((d/'case.json').read_bytes())})
(out/'manifest.json').write_text(json.dumps({'revision':'e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2','cases':manifest},indent=2)+'\n',encoding='utf8')
print(json.dumps({'prepared':len(manifest),'path':str(out)}))
