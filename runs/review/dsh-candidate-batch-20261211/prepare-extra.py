import hashlib,json
from pathlib import Path
root=Path(__file__).resolve().parents[3]; out=Path(__file__).resolve().parent/'staging-extra'; remote='cases/dsh-candidate-batch-20261211-v2'
suffix=b'\n\nUse only the provided input and task instructions. Do not search online for this task, its answer, or external solutions. Do not access answer files, scoring code, other instances, or historical runs. If the task cannot be completed from the provided materials alone, stop and report that limitation.\n'
def sha(b):return hashlib.sha256(b).hexdigest()
out.mkdir(exist_ok=False); manifest=[]
for task in ['160-6','469-9']:
 for i in range(1,4):
  p=root/f'cases/generated/spreadsheetbench-sample-data-200/spreadsheetbench-{task}-tc{i}/case.json'; c=json.loads(p.read_text(encoding='utf-8-sig')); base=(root/c['prompt_source']).read_bytes(); data=(root/c['input_source']).read_bytes()
  if sha(data)!=c['source_input_sha256']:raise ValueError(f'input hash mismatch {task} tc{i}')
  d=out/task/f'tc{i}'; d.mkdir(parents=True); (d/'prompt.md').write_bytes(base+suffix); (d/'base-prompt.md').write_bytes(base)
  s=out/'spreadsheet'/task/f'{i}_{task}_input.xlsx'; s.parent.mkdir(parents=True,exist_ok=True); s.write_bytes(data)
  c['prompt_source']=f'{remote}/{task}/tc{i}/prompt.md'; c['input_source']=f'{remote}/spreadsheet/{task}/{i}_{task}_input.xlsx'; c['case_version']=c['case_version']+'-integrity-instruction-v1'; (d/'case.json').write_text(json.dumps(c,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
  manifest.append({'task':task,'instance':i,'base_prompt_sha256':sha(base),'final_prompt_sha256':sha(base+suffix),'input_sha256':sha(data),'case_sha256':sha((d/'case.json').read_bytes())})
(out/'manifest-extra.json').write_text(json.dumps({'revision':'e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2','cases':manifest},indent=2)+'\n',encoding='utf8'); print(json.dumps({'prepared':len(manifest)}))
