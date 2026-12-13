import importlib.util, json
from pathlib import Path
from openpyxl import load_workbook
root=Path('.')
evaluator=root/'public/spreadsheetbench/evaluation/evaluation.py'
spec=importlib.util.spec_from_file_location('official_evaluation', evaluator)
mod=importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
items=[
 ('115-31','tc1',1,'runs/isolated/spreadsheetbench-openai-workstation-prep-20261208/candidate-audit/eval-side/answers/115-31/tc1/answer.xlsx','runs/review/doubao-spreadsheetbench-artifacts-20261210/115-31/tc1/115-31_1_output.xlsx'),
 ('115-31','tc2',2,'runs/isolated/spreadsheetbench-openai-workstation-prep-20261208/candidate-audit/eval-side/answers/115-31/tc2/answer.xlsx','runs/review/doubao-spreadsheetbench-artifacts-20261210/115-31/tc2/115-31_2_output.xlsx'),
 ('115-31','tc3',3,'runs/isolated/spreadsheetbench-openai-workstation-prep-20261208/candidate-audit/eval-side/answers/115-31/tc3/answer.xlsx','runs/review/doubao-spreadsheetbench-artifacts-20261210/115-31/tc3/115-31_3_output.xlsx'),
]
for task,tc,index,ans,out in items:
 case=json.loads((root/f'runs/isolated/spreadsheetbench-cross-harness-unified-prep-20261209/cases/{task}/{tc}/case.json').read_text(encoding='utf-8'))
 wa=load_workbook(ans,data_only=True); wo=load_workbook(out,data_only=True); diffs=[]
 for ref in case['answer_position'].split(','):
  if '!' in ref: sheet,rng=ref.split('!',1);sheet=sheet.strip("'")
  else: sheet=wa.sheetnames[0];rng=ref
  rng=rng.strip("'")
  for cell in mod.generate_cell_names(rng):
   a=wa[sheet][cell].value; b=wo[sheet][cell].value
   if not mod.compare_cell_value(a,b):
    diffs.append({'sheet':sheet,'cell':cell,'expected':a,'actual':b,'expected_type':type(a).__name__,'actual_type':type(b).__name__})
 result={'task_id':task,'instance':tc,'official_comparison':'failed' if diffs else 'passed','compared_cell_count':len(case['answer_position'].split(',')),'mismatch_count':len(diffs),'mismatches':diffs}
 target=root/f'runs/review/doubao-spreadsheetbench-artifacts-20261210/diagnostics/{task}-{tc}-cell-diffs.json'
 target.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 print(json.dumps({'task_id':task,'instance':tc,'mismatch_count':len(diffs),'mismatch_cells':[d['sheet']+'!'+d['cell'] for d in diffs]},ensure_ascii=False))
